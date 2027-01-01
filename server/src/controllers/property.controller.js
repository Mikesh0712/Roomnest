import * as propertyService from '../services/property.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { recordAudit } from '../services/audit.service.js';

export const createProperty = async (req, res, next) => {
  try {
    const property = await propertyService.createProperty(req.body, req.user);
    recordAudit({
      actor: req.user._id,
      action: 'PROPERTY_CREATED',
      entityType: 'Property',
      entityId: property.id,
      newValue: { title: property.title, city: property.city, rent: property.rent },
      req
    });
    return sendSuccess(res, 201, 'Property created successfully', property);
  } catch (error) {
    next(error);
  }
};

export const getCities = async (req, res, next) => {
  try {
    const cities = await propertyService.getCitySummaries();
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    return sendSuccess(res, 200, 'Cities summary retrieved successfully', cities, { totalCities: cities.length });
  } catch (error) {
    next(error);
  }
};

export const getProperties = async (req, res, next) => {
  try {
    const properties = await propertyService.searchProperties(req.query);
    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    return sendSuccess(res, 200, 'Properties retrieved successfully', properties, { total: properties.length });
  } catch (error) {
    next(error);
  }
};

export const getNearbyProperties = async (req, res, next) => {
  try {
    const { latitude, longitude, radius } = req.query;
    if (!latitude || !longitude) {
      return res.status(400).json({ success: false, message: 'Latitude and longitude parameters are required' });
    }
    const properties = await propertyService.getNearbyProperties(latitude, longitude, radius);
    return sendSuccess(res, 200, 'Nearby properties retrieved successfully', properties, { total: properties.length });
  } catch (error) {
    next(error);
  }
};

export const getPropertyById = async (req, res, next) => {
  try {
    const property = await propertyService.getPropertyById(req.params.id);
    return sendSuccess(res, 200, 'Property details retrieved successfully', property);
  } catch (error) {
    next(error);
  }
};

export const updatePropertyStatus = async (req, res, next) => {
  try {
    const property = await propertyService.updatePropertyStatus(req.params.id, req.body, req.user);
    return sendSuccess(res, 200, 'Property status updated successfully', property);
  } catch (error) {
    next(error);
  }
};

export const confirmAvailability = async (req, res, next) => {
  try {
    const property = await propertyService.confirmAvailability(req.params.id, req.user);
    return sendSuccess(res, 200, 'Property availability reconfirmed successfully', property);
  } catch (error) {
    next(error);
  }
};

export const compareProperties = async (req, res, next) => {
  try {
    const { ids } = req.query;
    if (!ids) {
      return res.status(400).json({ success: false, message: 'Comma-separated property ids query parameter required' });
    }
    const idsArray = ids.split(',').map(id => id.trim());
    const properties = await propertyService.compareProperties(idsArray);
    return sendSuccess(res, 200, 'Properties retrieved for comparison', properties);
  } catch (error) {
    next(error);
  }
};

export const deleteProperty = async (req, res, next) => {
  try {
    const result = await propertyService.deleteProperty(req.params.id, req.user);
    recordAudit({
      actor: req.user._id,
      action: 'PROPERTY_DELETED',
      entityType: 'Property',
      entityId: req.params.id,
      req
    });
    return sendSuccess(res, 200, 'Property deleted successfully', result);
  } catch (error) {
    next(error);
  }
};
