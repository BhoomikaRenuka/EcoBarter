/**
 * aiController.js
 *
 * Handles all AI-related API requests.
 *
 * Rate-limit optimisations (each /api/ai/chat now makes EXACTLY 1 Gemini call):
 *  - detectSpam      → synchronous regex heuristics (was 1 Gemini call)
 *  - parsePickupRequest → synchronous regex heuristics (was 1 Gemini call)
 *  - suggestQuickReplies → synchronous keyword map   (was 1 Gemini call)
 *  - analyzeEcoActivities → removed from chat handler (was 1 Gemini call)
 *  - chatWithAI      → the ONLY remaining Gemini call (cached for 5 min)
 *
 *  Result: 5 Gemini calls/message → 1 Gemini call/message
 *  Free-tier headroom: 15 RPM available vs 1 consumed per message.
 */

const {
    chatWithAI,
    generateBarterSuggestions,
    classifyWasteFromImage,
    parsePickupRequest,     // synchronous regex — no Gemini call
    parseTrackingQuery,     // uses socket state — no Gemini call
    suggestQuickReplies,    // synchronous keyword map — no Gemini call
    detectSpam,             // synchronous heuristics — no Gemini call
    translateMessage,
    analyzeEcoActivities,   // used only in POST /api/ai/analyze-eco
} = require('../../services/aiService');

const WasteRequest         = require('../models/WasteRequest');
const mediaService         = require('../modules/media/mediaService');
const User                 = require('../models/User');
const Item                 = require('../models/Item');
const PickupTransaction    = require('../models/PickupTransaction');
const BarterRequest        = require('../models/BarterRequest');
const { ApiError }         = require('../utils/ApiError');
const { aiCache, DEFAULTS } = require('../utils/aiCache');

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Converts a relative date string ('today'/'tomorrow') to a yyyy-mm-dd string.
 */
function resolvePickupDate(parsed) {
    const d = new Date();
    if (parsed.date === 'tomorrow') d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
}

const TIME_SLOT_MAP = {
    morning:   '09:00-12:00',
    afternoon: '14:00-17:00',
    evening:   '18:00-21:00',
};

// ── chat ──────────────────────────────────────────────────────────────────────

/**
 * POST /api/ai/chat
 *
 * Body (pre-validated by chatValidation middleware):
 *   { message: string, history?: Array, language?: 'en'|'hi'|'kn' }
 */
async function chat(req, res) {
    const { message, history = [], language = 'en' } = req.body;
    const userId = req.user._id;

    // ── 1. Spam check (synchronous heuristics — no Gemini call) ──────────────
    const recentMessages = history.slice(-10).map(h => ({
        content: h.content,
        timestamp: new Date(),
    }));
    const spamResult = detectSpam(message, recentMessages);
    if (spamResult.isSpam && spamResult.confidence > 0.7) {
        throw new ApiError(400, 'Message flagged as spam', { spamDetection: spamResult });
    }

    // ── 2. Fetch user context ─────────────────────────────────────────────────
    const user = await User.findById(userId).select('ecoScore credits');
    if (!user) throw new ApiError(404, 'User not found');

    const [items, pickups] = await Promise.all([
        Item.find({ userId }).select('name category status').limit(10),
        PickupTransaction.find({ userId }).select('status scheduledDate wasteType').limit(5),
    ]);

    const context = {
        userInfo: { ecoScore: user.ecoScore, walletCredits: user.credits, items, pickups },
        history,
        language,
    };

    // ── 3. Resolve response (tracking or AI chat) — with cache ───────────────
    // ONE Gemini call maximum per request from this point on.
    let response;
    let cacheHit = false;

    // Tracking queries are resolved from socket state — no Gemini call needed
    const trackingInfo = await parseTrackingQuery(message, userId);
    if (trackingInfo) {
        response = trackingInfo.found
            ? `📍 **Live Tracking Update**\n\n${trackingInfo.message}\n\n*Location last updated: ${new Date(trackingInfo.lastUpdated).toLocaleTimeString()}*`
            : trackingInfo.message;
    } else {
        // Cache key: generic message text + language (excludes personal ecoScore so
        // common generic questions like "how do I recycle?" are shared across users)
        const cacheKey = aiCache.key('chat', message, language);
        const cached   = aiCache.get(cacheKey);

        if (cached) {
            response = cached;
            cacheHit = true;
        } else {
            // ← THE ONLY Gemini API call in this handler
            response = await chatWithAI(message, context);
            aiCache.set(cacheKey, response, DEFAULTS.chat);
        }
    }

    // ── 4. Attempt auto-pickup scheduling (synchronous regex — no Gemini call) ─
    let pickupCreated = null;
    try {
        const pickupParse = parsePickupRequest(message);

        if (pickupParse.isPickupRequest) {
            const dateString = resolvePickupDate(pickupParse);
            const timeSlot   = TIME_SLOT_MAP[pickupParse.timeSlot] || '10:00-13:00';

            const wasteRequest = await new WasteRequest({
                userId,
                wasteType: pickupParse.wasteType,
                quantity:  pickupParse.quantity || 1,
                location:  { lat: 12.9716, lng: 77.5946 },
                address:   'User location',
                date:       dateString,
                timeSlot,
                status:    'pending',
            }).save();

            pickupCreated = wasteRequest._id;
            response += `\n\n✅ **Pickup Scheduled!**\nRequest created for ${pickupParse.quantity}kg of ${pickupParse.wasteType} on ${dateString} during ${timeSlot}. A collector will contact you soon!`;
        }
    } catch (pickupErr) {
        console.error('Pickup auto-creation error:', pickupErr);
        response += '\n\n❌ Sorry, I couldn\'t schedule the pickup automatically. Please use the waste pickup page to schedule manually.';
    }

    // ── 5. Quick-reply suggestions (synchronous keyword heuristics — no Gemini call) ─
    const quickReplies = suggestQuickReplies(history, message);

    res.set('X-Cache-Hit', cacheHit ? 'true' : 'false');
    return res.json({ response, pickupCreated, quickReplies });
}

// ── barterSuggestions ─────────────────────────────────────────────────────────

/** POST /api/ai/barter-suggestions */
async function barterSuggestions(req, res) {
    const userId = req.user._id;

    const [userItems, marketplaceItems, user] = await Promise.all([
        Item.find({ seller: userId, status: 'Available' })
            .select('title description category price').populate('seller', 'name'),
        Item.find({ seller: { $ne: userId }, status: 'Available' })
            .select('title description category price').populate('seller', 'name').limit(20),
        User.findById(userId).select('ecoScore credits'),
    ]);

    if (!user) throw new ApiError(404, 'User not found');

    const suggestions = await generateBarterSuggestions(
        userItems,
        marketplaceItems,
        { ecoScore: user.ecoScore, walletCredits: user.credits },
    );

    return res.json({
        userItems,
        marketplaceItems: marketplaceItems.slice(0, 10),
        suggestions,
    });
}

// ── classifyWaste ─────────────────────────────────────────────────────────────

/** POST /api/ai/classify-waste  (multipart/form-data, field: image) */
async function classifyWaste(req, res) {
    const file = req.file;
    if (!file) throw new ApiError(400, 'No image file provided');

    // File type + size already validated by multer in routes; belt-and-suspenders here
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.mimetype)) {
        throw new ApiError(400, 'Invalid file type. Only JPEG, PNG, and WebP images are allowed.');
    }
    if (file.size > 5 * 1024 * 1024) {
        throw new ApiError(400, 'File too large. Maximum size is 5 MB.');
    }

    const ext        = (file.originalname.split('.').pop() || 'jpg').replace(/[^a-zA-Z0-9]/g, '');
    const fileName   = `waste-${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`;
    const upload     = await mediaService.uploadToCloudinary(file.buffer, fileName, 'waste-classification');
    const classification = await classifyWasteFromImage(upload.secure_url);

    return res.json({ success: true, classification, imageUrl: upload.secure_url });
}

// ── quickReplies ──────────────────────────────────────────────────────────────

/** POST /api/ai/quick-replies */
async function quickReplies(req, res) {
    const { message, conversationHistory = [] } = req.body;

    const cacheKey   = aiCache.key('quickReply', message);
    let   suggestions = aiCache.get(cacheKey);

    if (!suggestions) {
        suggestions = await suggestQuickReplies(conversationHistory, message);
        aiCache.set(cacheKey, suggestions, DEFAULTS.quickReply);
    }

    res.set('X-Cache-Hit', suggestions ? 'true' : 'false');
    return res.json({ suggestions });
}

// ── detectSpamMessage ─────────────────────────────────────────────────────────

/** POST /api/ai/detect-spam */
async function detectSpamMessage(req, res) {
    const { message, recentMessages = [] } = req.body;
    const spamResult = await detectSpam(message, recentMessages);
    return res.json({ spamDetection: spamResult });
}

// ── translate ─────────────────────────────────────────────────────────────────

/** POST /api/ai/translate */
async function translate(req, res) {
    const { message, targetLanguage, sourceLanguage = 'auto' } = req.body;

    // Translations are stable — cache aggressively (30 min)
    const cacheKey  = aiCache.key('translate', message, targetLanguage, sourceLanguage);
    let   cached    = aiCache.get(cacheKey);
    let   cacheHit  = false;

    if (cached) {
        cacheHit = true;
    } else {
        cached = await translateMessage(message, targetLanguage, sourceLanguage);
        aiCache.set(cacheKey, cached, DEFAULTS.translate);
    }

    res.set('X-Cache-Hit', cacheHit ? 'true' : 'false');
    return res.json({ translation: cached });
}

// ── analyzeEco ────────────────────────────────────────────────────────────────

/** POST /api/ai/analyze-eco */
async function analyzeEco(req, res) {
    const userId = req.user._id;

    const user = await User.findById(userId)
        .select('ecoScore co2SavedKg wasteRecycledKg itemsReusedCount credits');
    if (!user) throw new ApiError(404, 'User not found');

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const dateFilter = { createdAt: { $gte: thirtyDaysAgo } };

    const [recentPickups, recentBarters] = await Promise.all([
        PickupTransaction.find({
            $or: [{ userId }, { collectorId: userId }],
            ...dateFilter,
        }).select('weightKg amount createdAt').sort({ createdAt: -1 }).limit(10),

        BarterRequest.find({
            $or: [{ fromUser: userId }, { toUser: userId }],
            status: 'accepted',
            ...dateFilter,
        }).select('createdAt').sort({ createdAt: -1 }).limit(10),
    ]);

    const recentActivities = [
        ...recentPickups.map(p => ({
            type: 'waste_pickup',
            description: `Recycled ${p.weightKg}kg of waste`,
            date: p.createdAt,
        })),
        ...recentBarters.map(b => ({
            type: 'barter',
            description: 'Successfully bartered an item',
            date: b.createdAt,
        })),
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    const analysis = await analyzeEcoActivities(user, recentActivities);

    return res.json({
        userStats: {
            ecoScore:        user.ecoScore,
            co2SavedKg:      user.co2SavedKg,
            wasteRecycledKg: user.wasteRecycledKg,
            itemsReusedCount: user.itemsReusedCount,
            credits:          user.credits,
        },
        recentActivities: recentActivities.slice(0, 5),
        analysis,
    });
}

// ── Exports ───────────────────────────────────────────────────────────────────

module.exports = {
    chat,
    barterSuggestions,
    classifyWaste,
    quickReplies,
    detectSpamMessage,
    translate,
    analyzeEco,
};