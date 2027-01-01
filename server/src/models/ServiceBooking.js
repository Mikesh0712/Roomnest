import mongoose from 'mongoose';

const serviceBookingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  service: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'NearbyService'
  },
  customerName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 60
  },
  customerPhone: {
    type: String,
    required: true,
    trim: true,
    maxlength: 20
  },
  serviceName: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  city: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  locality: {
    type: String,
    default: '',
    trim: true
  },
  quotedAmountInr: {
    type: Number,
    default: 0,
    min: 0
  },
  affiliateCommissionInr: {
    type: Number,
    default: 0,
    min: 0
  },
  preferredDate: {
    type: String,
    default: ''
  },
  notes: {
    type: String,
    default: '',
    maxlength: 400
  },
  status: {
    type: String,
    enum: ['requested', 'confirmed', 'completed', 'cancelled'],
    default: 'requested',
    index: true
  }
}, { timestamps: true });

export const ServiceBooking = mongoose.model('ServiceBooking', serviceBookingSchema);
