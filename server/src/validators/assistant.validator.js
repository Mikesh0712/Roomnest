import { z } from 'zod';

export const assistantChatSchema = z.object({
  message: z.string()
    .trim()
    .min(1, 'Please enter a message')
    .max(400, 'Message must not exceed 400 characters'),
  city: z.string().trim().max(60).optional(),
  maxRent: z.number().min(0).max(200000).optional(),
  activeTab: z.string().trim().max(40).optional()
});

export const assistantFeedbackSchema = z.object({
  stateKey: z.string().trim().min(3).max(120),
  action: z.enum([
    'balanced_match',
    'safety_first',
    'budget_optimizer',
    'amenity_comfort',
    'proximity_popular'
  ]),
  eventType: z.enum([
    'helpful',
    'not_relevant',
    'property_clicked',
    'visit_booked'
  ]).default('helpful')
});
