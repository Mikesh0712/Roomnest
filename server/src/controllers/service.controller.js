import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import * as serviceService from '../services/service.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

const tryAttachUser = async (req) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET || 'roomnest_super_secret_jwt_key_prod_2026_india';
    const decoded = jwt.verify(token, secret);
    if (!decoded?.id) return null;
    return await User.findById(decoded.id).select('_id name role').lean();
  } catch {
    return null;
  }
};

export const getNearbyServices = async (req, res, next) => {
  try {
    const { latitude, longitude, radius, category, city } = req.query;
    const services = await serviceService.searchNearbyServices(latitude, longitude, radius, category, city);
    return sendSuccess(res, 200, 'Nearby services retrieved successfully', services, { total: services.length });
  } catch (error) {
    next(error);
  }
};

export const createService = async (req, res, next) => {
  try {
    const service = await serviceService.createService(req.body, req.user);
    return sendSuccess(res, 201, 'Service provider listing created successfully', service);
  } catch (error) {
    next(error);
  }
};

export const bookService = async (req, res, next) => {
  try {
    const authUser = req.user || (await tryAttachUser(req));
    const booking = await serviceService.bookRelocationService(req.body, authUser);
    return sendSuccess(res, 201, 'Relocation service booking saved to MongoDB', booking);
  } catch (error) {
    next(error);
  }
};

export const getMyServiceBookings = async (req, res, next) => {
  try {
    const list = await serviceService.getUserServiceBookings(req.user);
    return sendSuccess(res, 200, 'Service bookings retrieved', list);
  } catch (error) {
    next(error);
  }
};
