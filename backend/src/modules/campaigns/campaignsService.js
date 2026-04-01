const mongoose = require('mongoose')
const Campaign = require('../../models/Campaign')
const User = require('../../models/User')
const Transaction = require('../../models/Transaction')
const PlatformSetting = require('../../models/PlatformSetting')

function normalizeStatus(campaign) {
  const max = Number(campaign.maxParticipants || 0)
  const joined = Array.isArray(campaign.participants) ? campaign.participants.length : 0
  if (campaign.status === 'COMPLETED') return 'COMPLETED'
  if (max > 0 && joined >= max) return 'FULL'
  return 'OPEN'
}

function toPlain(campaignDoc) {
  const obj = campaignDoc.toObject ? campaignDoc.toObject() : campaignDoc
  return {
    ...obj,
    status: normalizeStatus(obj),
  }
}

async function getCampaignRewardCredits() {
  const setting = await PlatformSetting.findOne({ key: 'campaign_reward_credits' }).lean()
  const value = Number(setting?.value)
  return Number.isFinite(value) && value >= 0 ? value : 10
}

async function awardVolunteerCredits({ userId, campaignId, credits }) {
  if (!Number.isFinite(credits) || credits <= 0) return
  await User.updateOne({ _id: userId }, { $inc: { credits } })
  await Transaction.create({
    buyer: null,
    seller: userId,
    item: null,
    credits,
    type: 'wallet_adjustment',
    meta: { reason: 'campaign_volunteer_reward', campaignId: String(campaignId) },
  })
}

async function listCampaigns({ q, status }) {
  const filter = {}
  if (q) {
    filter.$or = [{ title: { $regex: q, $options: 'i' } }, { location: { $regex: q, $options: 'i' } }]
  }
  if (status && ['OPEN', 'FULL', 'COMPLETED'].includes(status)) {
    filter.status = status
  }

  const campaigns = await Campaign.find(filter)
    .sort({ createdAt: -1 })
    .populate('organizer', '_id name profilePic')
    .populate('participants', '_id name profilePic')

  return { campaigns: campaigns.map(toPlain) }
}

async function createCampaign({ userId, payload }) {
  const rewardCredits = await getCampaignRewardCredits()
  const campaign = await Campaign.create({
    ...payload,
    organizer: userId,
    participants: [new mongoose.Types.ObjectId(userId)],
    rewardedParticipants: [new mongoose.Types.ObjectId(userId)],
    status: 'OPEN',
  })
  await awardVolunteerCredits({ userId, campaignId: campaign._id, credits: rewardCredits })

  const populated = await Campaign.findById(campaign._id)
    .populate('organizer', '_id name profilePic')
    .populate('participants', '_id name profilePic')
  return toPlain(populated)
}

async function getCampaignById(id) {
  const campaign = await Campaign.findById(id)
    .populate('organizer', '_id name profilePic')
    .populate('participants', '_id name profilePic')

  if (!campaign) {
    const err = new Error('Campaign not found')
    err.statusCode = 404
    throw err
  }

  return toPlain(campaign)
}

async function joinCampaign({ campaignId, userId }) {
  const campaign = await Campaign.findById(campaignId)
  if (!campaign) {
    const err = new Error('Campaign not found')
    err.statusCode = 404
    throw err
  }
  if (campaign.status === 'COMPLETED') {
    const err = new Error('Campaign already completed')
    err.statusCode = 400
    throw err
  }

  const already = campaign.participants.some((p) => p.toString() === userId.toString())
  if (already) {
    const populatedAlready = await Campaign.findById(campaignId)
      .populate('organizer', '_id name profilePic')
      .populate('participants', '_id name profilePic')
    return toPlain(populatedAlready)
  }

  const max = Number(campaign.maxParticipants || 0)
  if (max > 0 && campaign.participants.length >= max) {
    campaign.status = 'FULL'
    await campaign.save()
    const err = new Error('Campaign is full')
    err.statusCode = 400
    throw err
  }

  campaign.participants.push(new mongoose.Types.ObjectId(userId))
  const alreadyRewarded = Array.isArray(campaign.rewardedParticipants)
    ? campaign.rewardedParticipants.some((p) => p.toString() === userId.toString())
    : false
  if (!alreadyRewarded) {
    campaign.rewardedParticipants = [...(campaign.rewardedParticipants || []), new mongoose.Types.ObjectId(userId)]
  }
  campaign.status = normalizeStatus(campaign)
  await campaign.save()
  if (!alreadyRewarded) {
    const rewardCredits = await getCampaignRewardCredits()
    await awardVolunteerCredits({ userId, campaignId: campaign._id, credits: rewardCredits })
  }

  const populated = await Campaign.findById(campaignId)
    .populate('organizer', '_id name profilePic')
    .populate('participants', '_id name profilePic')
  return toPlain(populated)
}

async function getMyVolunteerHistory(userId) {
  const rewardCredits = await getCampaignRewardCredits()
  const campaigns = await Campaign.find({ participants: userId })
    .sort({ dateTime: -1, createdAt: -1 })
    .populate('organizer', '_id name profilePic')
    .lean()

  const userIdText = String(userId)
  const activities = campaigns.map((c) => {
    const derivedStatus = normalizeStatus(c)
    const isOrganizer = String(c.organizer?._id || c.organizer) === userIdText
    const pointsGained = rewardCredits
    return {
      campaignId: String(c._id),
      title: c.title,
      location: c.location || '',
      dateTime: c.dateTime || null,
      status: derivedStatus,
      role: isOrganizer ? 'organizer' : 'participant',
      pointsGained,
    }
  })

  const totalPointsGained = activities.reduce((sum, a) => sum + Number(a.pointsGained || 0), 0)
  return { activities, totalPointsGained }
}

module.exports = { listCampaigns, createCampaign, getCampaignById, joinCampaign, getMyVolunteerHistory }

