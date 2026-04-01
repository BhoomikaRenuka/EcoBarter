const mongoose = require('mongoose')

const TransactionSchema = new mongoose.Schema(
  {
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item' },

    credits: { type: Number, required: true, min: 0 }, // amount transferred
    type: {
      type: String,
      enum: [
        'wallet_purchase',
        'qr_payment',
        'barter_credits',
        'wallet_transfer',
        'collector_earning',
        'wallet_adjustment',
      ],
      required: true,
    },

    meta: { type: Object, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

module.exports = mongoose.model('Transaction', TransactionSchema)

