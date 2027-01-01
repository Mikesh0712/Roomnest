import mongoose from 'mongoose';
import { Property } from '../models/Property.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';
import { calculateHaversineDistance } from '../utils/distance.js';
import { escapeRegex } from '../utils/sanitize.js';
import { responseCache } from '../utils/cache.js';

const sanitizeBrandCopy = (text = '') =>
  String(text)
    .replace(/\bStanza\s+Living\s*/gi, '')
    .replace(/\bStanza\s*\(Public Directory\)/gi, 'Direct Residence Management')
    .trim();

const formatPropertyRecord = (p) => {
  const { publicWebsite, ...safeProp } = p;
  const coords = p.location?.coordinates || [0, 0];
  const images = Array.isArray(p.photos) && p.photos.length > 0
    ? p.photos
    : (p.thumbnail ? [p.thumbnail] : []);

  const rawOwnerName = sanitizeBrandCopy(p.ownerName || '');
  const ownerDisplayName = rawOwnerName && !/stanza/i.test(rawOwnerName)
    ? rawOwnerName
    : p.owner?.name
      || p.broker?.name
      || (p.sourceType === 'public_directory' ? 'RoomNest Partner Residence' : 'Direct Property Owner');

  const ownerTypeLabel = p.sourceType === 'public_directory'
    ? 'Managed Residence · RoomNest Concierge'
    : p.sourceType === 'verified_broker' || p.broker
      ? 'Verified Broker Partner'
      : 'Direct Property Owner';

  return {
    ...safeProp,
    title: sanitizeBrandCopy(p.title),
    description: sanitizeBrandCopy(p.description),
    ownerName: ownerDisplayName,
    id: String(p._id),
    rent: p.monthlyRent,
    deposit: p.securityDeposit || 0,
    images,
    lat: coords[1],
    lng: coords[0],
    verifiedOwner: p.verificationStatus === 'verified',
    isAvailable: p.status === 'available',
    genderPreference: Array.isArray(p.suitableFor) && p.suitableFor.length > 0
      ? p.suitableFor.join(', ')
      : 'Unisex',
    tenantType: Array.isArray(p.suitableFor) && p.suitableFor.length > 0
      ? p.suitableFor.join(', ')
      : 'Students & Professionals',
    ownerInfo: {
      name: ownerDisplayName,
      type: ownerTypeLabel,
      phone: p.contactPhone || p.owner?.phone || p.broker?.phone || '',
      whatsapp: (p.contactPhone || p.owner?.phone || '').replace(/\D/g, ''),
      verified: p.verificationStatus === 'verified'
    }
  };
};

export const createProperty = async (propertyData, user) => {
  const {
    longitude,
    latitude,
    ...restData
  } = propertyData;

  const location = {
    type: 'Point',
    coordinates: [longitude, latitude]
  };

  const propertyPayload = {
    ...restData,
    location,
    lastAvailabilityConfirmedAt: new Date(),
    statusUpdatedAt: new Date()
  };

  if (user.role === 'owner') {
    propertyPayload.owner = user._id;
    propertyPayload.ownerName = user.name;
    propertyPayload.sourceType = 'verified_owner';
  } else if (user.role === 'broker') {
    propertyPayload.broker = user._id;
    propertyPayload.ownerName = user.name;
    propertyPayload.sourceType = 'verified_broker';
  } else if (user.role === 'admin') {
    propertyPayload.owner = user._id;
    propertyPayload.ownerName = user.name;
  }

  const property = await Property.create(propertyPayload);
  responseCache.delPrefix('properties:');
  responseCache.delPrefix('cities:');
  return formatPropertyRecord(property.toObject());
};

export const getCitySummaries = async () => {
  const cacheKey = 'cities:summary';
  const cached = responseCache.get(cacheKey);
  if (cached) return cached;

  if (mongoose.connection.readyState !== 1) {
    return [];
  }

  const summary = await Property.aggregate([
    { $match: { status: 'available' } },
    {
      $group: {
        _id: { city: '$city', state: '$state' },
        count: { $sum: 1 },
        minRent: { $min: '$monthlyRent' },
        maxRent: { $max: '$monthlyRent' },
        avgRent: { $avg: '$monthlyRent' },
        centerLng: { $avg: { $arrayElemAt: ['$location.coordinates', 0] } },
        centerLat: { $avg: { $arrayElemAt: ['$location.coordinates', 1] } },
        localities: { $addToSet: '$locality' }
      }
    },
    {
      $project: {
        _id: 0,
        city: '$_id.city',
        state: '$_id.state',
        count: 1,
        minRent: 1,
        maxRent: 1,
        avgRent: { $round: ['$avgRent', 0] },
        centerLat: 1,
        centerLng: 1,
        localities: { $slice: ['$localities', 12] }
      }
    },
    { $sort: { count: -1, city: 1 } }
  ]);

  responseCache.set(cacheKey, summary, 60000);
  return summary;
};

export const searchProperties = async (queryParams) => {
  const cacheKey = 'properties:' + JSON.stringify(queryParams || {});
  const cached = responseCache.get(cacheKey);
  if (cached) return cached;

  const {
    city,
    state,
    locality,
    search,
    propertyType,
    minRent,
    maxRent,
    suitableFor,
    gender,
    sharingType,
    amenities,
    propertyStatus,
    verifiedOwner,
    verifiedBroker,
    verifiedProperty,
    latitude,
    longitude,
    maxDistance,
    limit = 60,
    page = 1,
    sortBy = 'newest'
  } = queryParams;

  const query = {};

  // Escape regex metacharacters to eliminate ReDoS and regex injection attacks
  if (city && city.toLowerCase() !== 'all') query.city = new RegExp(`^${escapeRegex(city)}$`, 'i');
  if (state && state.toLowerCase() !== 'all') query.state = new RegExp(`^${escapeRegex(state)}$`, 'i');
  if (locality && locality.toLowerCase() !== 'all') query.locality = new RegExp(escapeRegex(locality), 'i');

  if (search) {
    const safeSearch = new RegExp(escapeRegex(search), 'i');
    query.$or = [
      { title: safeSearch },
      { locality: safeSearch },
      { city: safeSearch },
      { address: safeSearch },
      { landmark: safeSearch },
      { propertyType: safeSearch }
    ];
  }

  if (propertyType && propertyType !== 'All') {
    query.propertyType = new RegExp(`^${escapeRegex(propertyType)}$`, 'i');
  }
  if (propertyStatus) query.status = propertyStatus;

  // Rent filtering
  if (minRent || maxRent) {
    query.monthlyRent = {};
    if (minRent) query.monthlyRent.$gte = Number(minRent);
    if (maxRent) query.monthlyRent.$lte = Number(maxRent);
  }

  // Suitable for & Gender
  if (suitableFor) {
    const arr = Array.isArray(suitableFor) ? suitableFor : suitableFor.split(',');
    query.suitableFor = { $in: arr };
  }

  if (gender && gender !== 'All') {
    const genderTerm = gender.toLowerCase();
    query.suitableFor = { $in: [genderTerm, 'students', 'workingProfessionals', 'bachelors'] };
  }

  if (sharingType && sharingType !== 'All') {
    query.sharingType = sharingType;
  }

  // Amenities
  if (amenities) {
    const amenList = Array.isArray(amenities) ? amenities : amenities.split(',');
    query.amenities = { $all: amenList };
  }

  // Verification filters
  if (verifiedProperty === 'true') {
    query.verificationStatus = 'verified';
  }

  // Handle owner or broker verification filter joins
  if (verifiedOwner === 'true' || verifiedBroker === 'true') {
    const roleToFind = verifiedOwner === 'true' ? 'owner' : 'broker';
    const verifiedUsers = await User.find({ role: roleToFind, verificationStatus: 'verified' }).select('_id').lean();
    const ownerUserIds = verifiedUsers.map(u => u._id);
    if (roleToFind === 'owner') {
      query.owner = { $in: ownerUserIds };
    } else {
      query.broker = { $in: ownerUserIds };
    }
  }

  // Geospatial filtering if lat & lng provided
  if (latitude && longitude && maxDistance) {
    const radMeters = Number(maxDistance) || 5000;
    query.location = {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [Number(longitude), Number(latitude)]
        },
        $maxDistance: radMeters
      }
    };
  }

  // Deterministic Sorting
  let sortOption = { createdAt: -1 };
  if (sortBy === 'lowestRent') sortOption = { monthlyRent: 1 };
  else if (sortBy === 'highestRent') sortOption = { monthlyRent: -1 };
  else if (sortBy === 'recentlyUpdated') sortOption = { statusUpdatedAt: -1 };
  else if (sortBy === 'newest') sortOption = { createdAt: -1 };

  // Fast offline-Intranet fallback if MongoDB Atlas is unreachable on isolated LAN
  if (process.env.ALLOW_INTRANET === 'true' && mongoose.connection.readyState !== 1) {
    return [];
  }

  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 60, 1), 150);
  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const skipNum = (pageNum - 1) * limitNum;

  let properties = await Property.find(query)
    .populate('owner', 'name profilePhoto verificationStatus')
    .populate('broker', 'name profilePhoto verificationStatus')
    .sort(sortBy === 'nearest' && !(latitude && longitude) ? { createdAt: -1 } : sortOption)
    .skip(skipNum)
    .limit(limitNum)
    .lean();

  let formatted = properties.map(formatPropertyRecord);

  // If sortBy is nearest and lat/lng provided, sort in-memory by Haversine distance
  if (sortBy === 'nearest' && latitude && longitude) {
    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    formatted = formatted.map(pObj => {
      const dist = calculateHaversineDistance(
        latNum,
        lngNum,
        pObj.lat,
        pObj.lng
      );
      return { ...pObj, distanceMeters: dist };
    }).sort((a, b) => a.distanceMeters - b.distanceMeters);
  }

  responseCache.set(cacheKey, formatted, 30000);
  return formatted;
};

export const getNearbyProperties = async (latitude, longitude, radiusMeters = 5000) => {
  const latNum = Number(latitude);
  const lngNum = Number(longitude);
  const radNum = Number(radiusMeters);

  const properties = await Property.find({
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lngNum, latNum]
        },
        $maxDistance: radNum
      }
    }
  })
    .populate('owner', 'name verificationStatus')
    .populate('broker', 'name verificationStatus')
    .limit(50)
    .lean();

  return properties.map(p => {
    const pObj = formatPropertyRecord(p);
    const distanceMeters = calculateHaversineDistance(
      latNum,
      lngNum,
      pObj.lat,
      pObj.lng
    );
    return {
      property: pObj,
      distanceMeters,
      distanceKm: (distanceMeters / 1000).toFixed(2),
      rent: p.monthlyRent,
      status: p.status,
      verificationStatus: p.verificationStatus
    };
  });
};

export const getPropertyById = async (id) => {
  const property = await Property.findByIdAndUpdate(
    id,
    { $inc: { viewsCount: 1 } },
    { new: true }
  )
    .populate('owner', 'name profilePhoto verificationStatus')
    .populate('broker', 'name profilePhoto verificationStatus')
    .populate('mediaItems')
    .lean();

  if (!property) {
    throw new ApiError(404, 'Property listing not found');
  }

  return formatPropertyRecord(property);
};

export const updatePropertyStatus = async (id, statusData, user) => {
  const property = await Property.findById(id);
  if (!property) {
    throw new ApiError(404, 'Property listing not found');
  }

  // Authorization check
  const isOwner = property.owner && property.owner.toString() === user._id.toString();
  const isBroker = property.broker && property.broker.toString() === user._id.toString();
  const isAdmin = user.role === 'admin';

  if (!isOwner && !isBroker && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to update this property status');
  }

  const { status, statusReason, availableFrom } = statusData;

  property.status = status;
  if (statusReason !== undefined) property.statusReason = statusReason;
  if (availableFrom !== undefined) property.availableFrom = new Date(availableFrom);
  property.lastAvailabilityConfirmedAt = new Date();
  property.statusUpdatedAt = new Date();

  await property.save();
  responseCache.delPrefix('properties:');
  responseCache.delPrefix('cities:');
  return formatPropertyRecord(property.toObject());
};

export const confirmAvailability = async (id, user) => {
  const property = await Property.findById(id);
  if (!property) {
    throw new ApiError(404, 'Property listing not found');
  }

  // Broken Access Control / IDOR Defense: Only listing owner, assigned broker, or admin can confirm
  const isOwner = property.owner && property.owner.toString() === user._id.toString();
  const isBroker = property.broker && property.broker.toString() === user._id.toString();
  const isAdmin = user.role === 'admin';

  if (!isOwner && !isBroker && !isAdmin) {
    throw new ApiError(403, 'Access denied: You do not have permission to confirm availability for this property');
  }

  property.lastAvailabilityConfirmedAt = new Date();
  await property.save();
  responseCache.delPrefix('properties:');
  return formatPropertyRecord(property.toObject());
};

export const compareProperties = async (propertyIds) => {
  const validIds = propertyIds.slice(0, 4);
  const properties = await Property.find({ _id: { $in: validIds } })
    .populate('owner', 'name verificationStatus')
    .populate('broker', 'name verificationStatus')
    .lean();

  return properties.map(formatPropertyRecord);
};

export const deleteProperty = async (id, user) => {
  const property = await Property.findById(id);
  if (!property) {
    throw new ApiError(404, 'Property listing not found');
  }

  const isOwner = property.owner && property.owner.toString() === user._id.toString();
  const isBroker = property.broker && property.broker.toString() === user._id.toString();
  const isAdmin = user.role === 'admin';

  if (!isOwner && !isBroker && !isAdmin) {
    throw new ApiError(403, 'Access denied: You do not have permission to delete this property');
  }

  await property.deleteOne();
  responseCache.delPrefix('properties:');
  responseCache.delPrefix('cities:');
  return { deletedId: id };
};
