const mongoose = require('mongoose')

const campaignSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', maxlength: 4000 },
    category: { type: String, default: '', trim: true, maxlength: 60 },
    location: { type: String, default: '', trim: true, maxlength: 140 },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number },
    },
    dateTime: { type: Date },
    maxParticipants: { type: Number, default: 100, min: 1 },
    imageUrl: { type: String, default: '' },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    rewardedParticipants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['OPEN', 'FULL', 'COMPLETED'], default: 'OPEN', index: true },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Campaign', campaignSchema)

