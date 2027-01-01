import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property'
  },
  orderId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  paymentId: {
    type: String,
    default: ''
  },
  signature: {
    type: String,
    default: ''
  },
  kind: {
    type: String,
    enum: ['visit_escrow', 'owner_subscription', 'service_affiliate'],
    required: true,
    index: true
  },
  amountInr: {
    type: Number,
    required: true,
    min: 1
  },
  platformFeeInr: {
    type: Number,
    default: 0
  },
  refundable: {
    type: Boolean,
    default: true
  },
  gateway: {
    type: String,
    enum: ['razorpay_live', 'razorpay_test'],
    default: 'razorpay_test'
  },
  status: {
    type: String,
    enum: ['created', 'escrow_held', 'paid', 'refunded', 'failed'],
    default: 'created',
    index: true
  },
  description: {
    type: String,
    default: ''
  },
  refundedAt: {
    type: Date
  }
}, { timestamps: true });

export const Transaction = mongoose.model('Transaction', transactionSchema);
