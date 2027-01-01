import mongoose from 'mongoose';

const forumPostSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  userName: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: 60
  },
  role: {
    type: String,
    default: 'Student / Working Professional',
    trim: true,
    maxlength: 80
  },
  city: {
    type: String,
    required: true,
    default: 'India',
    trim: true,
    index: true
  },
  locality: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  type: {
    type: String,
    enum: ['looking', 'offering'],
    default: 'looking',
    index: true
  },
  budget: {
    type: Number,
    required: true,
    min: 1000,
    max: 150000
  },
  sharingType: {
    type: String,
    default: 'Double Sharing',
    trim: true,
    maxlength: 60
  },
  genderPref: {
    type: String,
    default: 'Any',
    trim: true,
    maxlength: 40
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: 800
  },
  amenitiesWanted: [{ type: String }],
  contactPhone: {
    type: String,
    required: [true, 'Contact phone is required'],
    trim: true,
    maxlength: 20
  },
  contactWhatsapp: {
    type: String,
    trim: true,
    maxlength: 20
  },
  verified: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

forumPostSchema.index({ city: 1, type: 1, createdAt: -1 });

export const ForumPost = mongoose.model('ForumPost', forumPostSchema);
