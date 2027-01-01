import { z } from 'zod';

export const createForumPostSchema = z.object({
  userName: z.string().trim().min(2, 'Name is required').max(60),
  role: z.string().trim().max(80).optional(),
  city: z.string().trim().min(2, 'City is required').max(60).default('India'),
  locality: z.string().trim().min(2, 'Locality is required').max(100),
  type: z.enum(['looking', 'offering']).default('looking'),
  budget: z.coerce.number().min(1000).max(150000),
  sharingType: z.string().trim().max(60).optional(),
  genderPref: z.string().trim().max(40).optional(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(800),
  amenitiesWanted: z.array(z.string().trim().max(40)).max(12).optional(),
  contactPhone: z.string().trim().min(10, 'Valid phone required').max(20),
  contactWhatsapp: z.string().trim().max(20).optional()
});
