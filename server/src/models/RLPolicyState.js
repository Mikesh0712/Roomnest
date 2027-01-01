import mongoose from 'mongoose';

const rlPolicyStateSchema = new mongoose.Schema({
  stateKey: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  qValues: {
    type: Map,
    of: Number,
    default: () => ({
      balanced_match: 0.62,
      safety_first: 0.60,
      budget_optimizer: 0.58,
      amenity_comfort: 0.56,
      proximity_popular: 0.57
    })
  },
  actionCounts: {
    type: Map,
    of: Number,
    default: () => ({
      balanced_match: 1,
      safety_first: 1,
      budget_optimizer: 1,
      amenity_comfort: 1,
      proximity_popular: 1
    })
  },
  totalEpisodes: {
    type: Number,
    default: 0
  },
  epsilon: {
    type: Number,
    default: 0.22
  },
  lastAction: {
    type: String,
    default: 'balanced_match'
  },
  lastReward: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

export const RLPolicyState = mongoose.model('RLPolicyState', rlPolicyStateSchema);
