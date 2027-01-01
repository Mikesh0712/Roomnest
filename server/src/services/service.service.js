import { NearbyService } from '../models/NearbyService.js';
import { ServiceBooking } from '../models/ServiceBooking.js';
import { calculateHaversineDistance } from '../utils/distance.js';
import { escapeRegex } from '../utils/sanitize.js';

export const searchNearbyServices = async (latitude, longitude, radiusMeters = 3000, category, city) => {
  const query = {};

  if (category && category !== 'All') query.category = category;
  if (city && city !== 'All') {
    query.$or = [
      { city: new RegExp(`^${escapeRegex(city)}$`, 'i') },
      { city: 'All' }
    ];
  }

  if (latitude && longitude) {
    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    const radNum = Number(radiusMeters);

    query.location = {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lngNum, latNum]
        },
        $maxDistance: radNum
      }
    };
  }

  const services = await NearbyService.find(query).sort({ verified: -1, rating: -1 }).lean().exec();

  if (latitude && longitude) {
    const latNum = Number(latitude);
    const lngNum = Number(longitude);

    return services.map(s => {
      const distanceMeters = calculateHaversineDistance(
        latNum,
        lngNum,
        s.location.coordinates[1],
        s.location.coordinates[0]
      );
      return {
        ...s,
        id: String(s._id),
        distanceMeters,
        distanceText: distanceMeters < 1000 ? `${distanceMeters}m` : `${(distanceMeters / 1000).toFixed(1)}km`
      };
    });
  }

  return services.map(s => ({ ...s, id: String(s._id) }));
};

export const createService = async (serviceData, user) => {
  const { longitude, latitude, ...rest } = serviceData;
  const location = {
    type: 'Point',
    coordinates: [longitude, latitude]
  };

  const service = await NearbyService.create({
    ...rest,
    location,
    provider: user ? user._id : undefined
  });

  return service;
};

export const bookRelocationService = async (bookingData, user) => {
  const quoted = Number(bookingData.quotedAmountInr || 0);
  // 12% partner referral/affiliate commission tracked for platform unit economics
  const affiliateCommissionInr = Math.round(quoted * 0.12);

  const booking = await ServiceBooking.create({
    user: user?._id,
    service: bookingData.serviceId || undefined,
    customerName: bookingData.customerName,
    customerPhone: bookingData.customerPhone,
    serviceName: bookingData.serviceName,
    category: bookingData.category,
    city: bookingData.city || 'India',
    locality: bookingData.locality || '',
    quotedAmountInr: quoted,
    affiliateCommissionInr,
    preferredDate: bookingData.preferredDate || new Date(Date.now() + 86400000).toISOString().split('T')[0],
    notes: bookingData.notes || '',
    status: 'requested'
  });

  return booking;
};

export const getUserServiceBookings = async (user) => {
  return await ServiceBooking.find({ user: user._id })
    .sort({ createdAt: -1 })
    .lean();
};
