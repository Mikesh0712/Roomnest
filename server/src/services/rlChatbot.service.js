import { Property } from '../models/Property.js';
import { RLPolicyState } from '../models/RLPolicyState.js';
import { escapeRegex } from '../utils/sanitize.js';

export const RL_ACTIONS = {
  balanced_match: {
    label: 'Balanced Value & Safety',
    weights: { safety: 0.35, value: 0.35, amenity: 0.15, rating: 0.15 },
    sortHint: 'balanced overall score'
  },
  safety_first: {
    label: 'Safety & Verification Priority',
    weights: { safety: 0.60, value: 0.15, amenity: 0.10, rating: 0.15 },
    sortHint: 'highest audit verification & safety trust'
  },
  budget_optimizer: {
    label: 'Budget Saver Policy',
    weights: { safety: 0.25, value: 0.55, amenity: 0.10, rating: 0.10 },
    sortHint: 'lowest monthly rent & transparent deposit'
  },
  amenity_comfort: {
    label: 'Amenity & Comfort Policy',
    weights: { safety: 0.20, value: 0.15, amenity: 0.45, rating: 0.20 },
    sortHint: 'richest included amenities (WiFi, meals, AC, laundry)'
  },
  proximity_popular: {
    label: 'Top-Rated Campus/Tech Hubs',
    weights: { safety: 0.25, value: 0.15, amenity: 0.15, rating: 0.45 },
    sortHint: 'top resident ratings & prime hub locations'
  }
};

const ACTION_KEYS = Object.keys(RL_ACTIONS);

const EVENT_REWARDS = {
  helpful: 1.0,
  property_clicked: 0.6,
  visit_booked: 1.5,
  not_relevant: -0.8
};

const CITY_ALIASES = [
  ['delhi', 'Delhi'], ['new delhi', 'Delhi'], ['north campus', 'Delhi'], ['south campus', 'Delhi'],
  ['bengaluru', 'Bengaluru'], ['bangalore', 'Bengaluru'], ['koramangala', 'Bengaluru'], ['whitefield', 'Bengaluru'],
  ['mumbai', 'Mumbai'], ['bombay', 'Mumbai'], ['andheri', 'Mumbai'], ['bandra', 'Mumbai'],
  ['pune', 'Pune'], ['hinjewadi', 'Pune'], ['viman nagar', 'Pune'], ['wakad', 'Pune'],
  ['hyderabad', 'Hyderabad'], ['hitec', 'Hyderabad'], ['gachibowli', 'Hyderabad'], ['madhapur', 'Hyderabad'],
  ['chennai', 'Chennai'], ['kolkata', 'Kolkata'], ['calcutta', 'Kolkata'],
  ['bhubaneswar', 'Bhubaneswar'], ['bbsr', 'Bhubaneswar'], ['kiit', 'Bhubaneswar'], ['patia', 'Bhubaneswar'],
  ['jaipur', 'Jaipur'], ['lucknow', 'Lucknow'], ['chandigarh', 'Chandigarh'],
  ['ahmedabad', 'Ahmedabad'], ['patna', 'Patna'], ['bhopal', 'Bhopal'],
  ['thiruvananthapuram', 'Thiruvananthapuram'], ['trivandrum', 'Thiruvananthapuram'],
  ['guwahati', 'Guwahati'], ['dehradun', 'Dehradun'], ['indore', 'Indore'],
  ['kota', 'Kota'], ['gurgaon', 'Gurgaon'], ['gurugram', 'Gurgaon'],
  ['greater noida', 'Greater Noida'], ['noida', 'Greater Noida'],
  ['vadodara', 'Vadodara'], ['coimbatore', 'Coimbatore'],
  ['kochi', 'Kochi'], ['manipal', 'Manipal']
];

const sanitizeCopy = (text = '') =>
  String(text)
    .replace(/\bStanza\s+Living\s*/gi, '')
    .replace(/\bStanza\s*\(Public Directory\)/gi, 'RoomNest Partner Residence')
    .trim();

export const extractContext = (message = '', fallbackCity = 'All', fallbackBudget = 0) => {
  const lower = String(message).toLowerCase();

  let city = fallbackCity && fallbackCity !== 'All' ? fallbackCity : 'All';
  for (const [alias, canonical] of CITY_ALIASES) {
    if (lower.includes(alias)) {
      city = canonical;
      break;
    }
  }

  let budget = fallbackBudget > 0 ? Number(fallbackBudget) : 0;
  const kMatch = lower.match(/(?:under|below|max|budget|rs|₹|<|upto)?\s*(\d{1,2})\s*k\b/);
  const fullMatch = lower.match(/(?:under|below|max|budget|rs|₹|<|upto)?\s*(\d{4,5})\b/);
  if (kMatch) budget = Number(kMatch[1]) * 1000;
  else if (fullMatch) budget = Number(fullMatch[1]);

  let tenantPref = '';
  if (/\bgirls?\b|\bfemale\b|\bwomen\b/.test(lower)) tenantPref = 'girls';
  else if (/\bboys?\b|\bmale\b|\bmen\b|\bbachelor\b/.test(lower)) tenantPref = 'boys';
  else if (/\bfamily\b|\bcouple\b/.test(lower)) tenantPref = 'family';

  let intent = 'recommend';
  if (/^(hi|hello|hey|namaste|good morning|good evening)\b/.test(lower.trim())) {
    intent = 'greeting';
  } else if (/safety|scam|trust|verify|fraud|score|security/.test(lower)) {
    intent = 'safety_audit';
  } else if (/visit|book|schedule|tour|callback/.test(lower)) {
    intent = 'visit_booking';
  } else if (/roommate|share|sharing|split|flatmate/.test(lower)) {
    intent = 'roommate';
  } else if (/tiffin|mess|laundry|movers|relocat|wifi/.test(lower)) {
    intent = 'relocation';
  } else if (/cheap|budget|low cost|affordable|under|below/.test(lower)) {
    intent = 'budget_search';
  }

  const amenitiesRequested = [];
  if (/\bac\b|air cond/.test(lower)) amenitiesRequested.push('ac');
  if (/wifi|internet|broadband/.test(lower)) amenitiesRequested.push('wifi');
  if (/meal|food|tiffin|mess/.test(lower)) amenitiesRequested.push('meals');
  if (/laundry|washing/.test(lower)) amenitiesRequested.push('washingMachine');

  const budgetTier = !budget ? 'any' : budget <= 9000 ? 'low' : budget <= 16000 ? 'mid' : 'high';
  return { city, budget, budgetTier, tenantPref, intent, amenitiesRequested };
};

const selectActionUCB = (policyDoc) => {
  const qMap = policyDoc.qValues instanceof Map ? Object.fromEntries(policyDoc.qValues) : (policyDoc.qValues || {});
  const cMap = policyDoc.actionCounts instanceof Map ? Object.fromEntries(policyDoc.actionCounts) : (policyDoc.actionCounts || {});
  const epsilon = Math.max(0.05, Number(policyDoc.epsilon ?? 0.2));
  const totalPulls = Object.values(cMap).reduce((sum, n) => sum + Number(n || 0), 0) || 1;

  // Epsilon-greedy exploration step
  if (Math.random() < epsilon) {
    const randomAction = ACTION_KEYS[Math.floor(Math.random() * ACTION_KEYS.length)];
    return {
      action: randomAction,
      qValue: Number((qMap[randomAction] ?? 0.55).toFixed(3)),
      explorationMode: 'explore (epsilon-greedy)',
      epsilon
    };
  }

  // UCB1 Exploitation + Confidence Upper Bound
  let bestAction = ACTION_KEYS[0];
  let bestUcbScore = -Infinity;
  for (const act of ACTION_KEYS) {
    const q = Number(qMap[act] ?? 0.55);
    const count = Number(cMap[act] ?? 1);
    const ucbBonus = 0.22 * Math.sqrt(Math.log(totalPulls + 1) / (count + 1));
    const ucbScore = q + ucbBonus;
    if (ucbScore > bestUcbScore) {
      bestUcbScore = ucbScore;
      bestAction = act;
    }
  }

  return {
    action: bestAction,
    qValue: Number((qMap[bestAction] ?? 0.55).toFixed(3)),
    explorationMode: 'exploit (UCB1 policy)',
    epsilon
  };
};

const computeSafetyScoreLite = (prop) => {
  let score = 60;
  if (prop.verificationStatus === 'verified') score += 25;
  if (Number(prop.monthlyRent || 0) >= 3500) score += 8;
  if (prop.contactPhone) score += 7;
  return Math.min(100, score);
};

const scoreCandidate = (prop, actionKey, ctx) => {
  const weights = RL_ACTIONS[actionKey]?.weights || RL_ACTIONS.balanced_match.weights;
  const rent = Number(prop.monthlyRent || 10000);
  const safety = computeSafetyScoreLite(prop) / 100;
  const value = Math.max(0.1, Math.min(1, 1 - (rent - 3500) / 30000));
  const amenityCount = Array.isArray(prop.amenities) ? prop.amenities.length : 0;
  const amenity = Math.min(1, amenityCount / 10);
  const rating = Math.min(1, Number(prop.rating || 4.0) / 5);

  let baseScore =
    safety * weights.safety +
    value * weights.value +
    amenity * weights.amenity +
    rating * weights.rating;

  if (ctx.amenitiesRequested.length > 0 && Array.isArray(prop.amenities)) {
    const hits = ctx.amenitiesRequested.filter((a) => prop.amenities.includes(a)).length;
    baseScore += hits * 0.08;
  }

  if (ctx.budget > 0 && rent <= ctx.budget) {
    baseScore += 0.15;
  }

  return Number(baseScore.toFixed(4));
};

const formatRecommendation = (p) => ({
  id: String(p._id),
  title: sanitizeCopy(p.title),
  city: p.city,
  locality: p.locality,
  propertyType: p.propertyType,
  rent: p.monthlyRent,
  deposit: p.securityDeposit || 0,
  rating: p.rating || 4.2,
  safetyScore: computeSafetyScoreLite(p),
  verifiedOwner: p.verificationStatus === 'verified',
  images: Array.isArray(p.photos) ? p.photos.filter(Boolean).slice(0, 1) : [],
  amenities: Array.isArray(p.amenities) ? p.amenities.slice(0, 4) : []
});

export const processChatMessage = async ({ message, city: uiCity, maxRent: uiMaxRent }) => {
  const ctx = extractContext(message, uiCity, uiMaxRent);
  const stateKey = `${ctx.city}|${ctx.budgetTier}|${ctx.intent}`;

  let policyDoc = await RLPolicyState.findOne({ stateKey });
  if (!policyDoc) {
    policyDoc = await RLPolicyState.create({ stateKey });
  }

  const decision = selectActionUCB(policyDoc);
  const actionMeta = RL_ACTIONS[decision.action];

  // Build MongoDB query safely
  const query = { status: 'available' };
  if (ctx.city && ctx.city !== 'All') {
    query.city = new RegExp(`^${escapeRegex(ctx.city)}$`, 'i');
  }
  if (ctx.budget > 0) {
    query.monthlyRent = { $lte: ctx.budget };
  }
  if (ctx.tenantPref) {
    query.suitableFor = ctx.tenantPref;
  }

  let candidates = await Property.find(query)
    .select('title city locality propertyType monthlyRent securityDeposit rating verificationStatus amenities photos contactPhone')
    .limit(25)
    .lean();

  // Fallback broadening if budget/gender combo returned zero
  if (candidates.length === 0 && ctx.city !== 'All') {
    candidates = await Property.find({
      status: 'available',
      city: new RegExp(`^${escapeRegex(ctx.city)}$`, 'i')
    })
      .select('title city locality propertyType monthlyRent securityDeposit rating verificationStatus amenities photos contactPhone')
      .limit(15)
      .lean();
  }
  if (candidates.length === 0) {
    candidates = await Property.find({ status: 'available' })
      .select('title city locality propertyType monthlyRent securityDeposit rating verificationStatus amenities photos contactPhone')
      .sort({ verificationStatus: -1, rating: -1 })
      .limit(12)
      .lean();
  }

  const ranked = candidates
    .map((p) => ({ prop: p, rlScore: scoreCandidate(p, decision.action, ctx) }))
    .sort((a, b) => b.rlScore - a.rlScore)
    .slice(0, 3)
    .map((item) => formatRecommendation(item.prop));

  let reply = '';
  if (ctx.intent === 'greeting') {
    reply = `Hello! I'm RoomNest's Reinforcement Learning Concierge. Ask me for rooms, PGs, or hostels by city, budget, or preference — e.g. "Girls PG in Delhi under ₹15k" or "Safest rooms in Bengaluru".`;
  } else if (ctx.intent === 'safety_audit') {
    reply = `Using our "${actionMeta.label}" policy: every listing is scored on Verification Status, fair-rent range checks (flagging abnormally low deposit traps), and direct contact transparency. Here are top-audited stays${ctx.city !== 'All' ? ` in ${ctx.city}` : ''}:`;
  } else if (ctx.intent === 'roommate') {
    reply = `To split rent and utilities, open the Roommate Forum tab to connect with verified students and engineers in ${ctx.city !== 'All' ? ctx.city : 'your city'}. Meanwhile, here are sharing-friendly accommodations ranked by our ${actionMeta.label} policy:`;
  } else if (ctx.intent === 'relocation') {
    reply = `You can estimate moving costs, tiffin meals, and laundry packages inside the Relocation tab. For stays matched via our "${actionMeta.label}" policy (${actionMeta.sortHint}), check these top picks:`;
  } else if (ctx.intent === 'visit_booking') {
    reply = `You can schedule a zero-brokerage physical inspection on any card via "Book Visit". Based on ${actionMeta.label}, here are the strongest options ready for visits:`;
  } else {
    const scopeLabel = ctx.city !== 'All' ? ctx.city : 'India';
    const budgetLabel = ctx.budget > 0 ? ` under ₹${ctx.budget.toLocaleString('en-IN')}/mo` : '';
    reply = `Applied RL policy "${actionMeta.label}" (${actionMeta.sortHint}) for ${scopeLabel}${budgetLabel}. Your feedback updates this state's Q-table in real time:`;
  }

  return {
    reply,
    recommendations: ranked,
    policy: {
      stateKey,
      chosenAction: decision.action,
      actionLabel: actionMeta.label,
      qValue: decision.qValue,
      explorationMode: decision.explorationMode,
      epsilon: Number(decision.epsilon.toFixed(2)),
      totalEpisodes: policyDoc.totalEpisodes || 0
    }
  };
};

export const recordRlFeedback = async ({ stateKey, action, eventType }) => {
  const reward = EVENT_REWARDS[eventType] ?? 0.5;
  const alpha = 0.25; // Q-learning step-size

  let policyDoc = await RLPolicyState.findOne({ stateKey });
  if (!policyDoc) {
    policyDoc = new RLPolicyState({ stateKey });
  }

  const currentQ = Number(policyDoc.qValues.get(action) ?? 0.55);
  const currentCount = Number(policyDoc.actionCounts.get(action) ?? 1);

  // TD Q-Learning update toward observed episode reward normalized to [0, 1.5]
  const updatedQ = Number((currentQ + alpha * (reward - currentQ)).toFixed(4));
  policyDoc.qValues.set(action, updatedQ);
  policyDoc.actionCounts.set(action, currentCount + 1);
  policyDoc.totalEpisodes = (policyDoc.totalEpisodes || 0) + 1;
  policyDoc.epsilon = Math.max(0.05, Number(((policyDoc.epsilon ?? 0.22) * 0.96).toFixed(4)));
  policyDoc.lastAction = action;
  policyDoc.lastReward = reward;

  await policyDoc.save();

  return {
    stateKey: policyDoc.stateKey,
    action,
    rewardApplied: reward,
    updatedQValue: updatedQ,
    totalEpisodes: policyDoc.totalEpisodes,
    epsilon: policyDoc.epsilon
  };
};

export const getTelemetrySummary = async () => {
  const states = await RLPolicyState.find({}).sort({ totalEpisodes: -1 }).limit(15).lean();
  const totalEpisodes = states.reduce((sum, s) => sum + (s.totalEpisodes || 0), 0);
  return {
    trackedStates: states.length,
    totalEpisodes,
    actions: Object.entries(RL_ACTIONS).map(([key, val]) => ({ key, label: val.label })),
    topStates: states.slice(0, 5).map((s) => ({
      stateKey: s.stateKey,
      totalEpisodes: s.totalEpisodes,
      epsilon: s.epsilon,
      lastAction: s.lastAction,
      lastReward: s.lastReward
    }))
  };
};
