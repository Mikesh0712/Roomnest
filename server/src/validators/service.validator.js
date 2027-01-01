import { z } from 'zod';
import { SERVICE_CATEGORIES } from '../config/constants.js';

export const createServiceSchema = z.object({
  name: z.string().min(3, 'Service name is required'),
  category: z.enum(SERVICE_CATEGORIES),
  description: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  website: z.string().optional(),
  address: z.string().optional(),
  city: z.string().min(2, 'City is required'),
  locality: z.string().optional(),
  longitude: z.number().or(z.string().transform(val => parseFloat(val))),
  latitude: z.number().or(z.string().transform(val => parseFloat(val))),
  priceRange: z.string().optional(),
  operatingHours: z.string().optional(),
  serviceArea: z.string().optional(),
  photos: z.array(z.string()).optional()
});

export const bookServiceSchema = z.object({
  serviceId: z.string().trim().optional(),
  customerName: z.string().trim().min(2, 'Your name is required').max(60),
  customerPhone: z.string().trim().min(10, 'Valid 10-digit phone required').max(20),
  serviceName: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(40),
  city: z.string().trim().min(2).max(60).default('India'),
  locality: z.string().trim().max(100).optional(),
  quotedAmountInr: z.coerce.number().min(0).max(200000).default(0),
  preferredDate: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(400).optional()
});
