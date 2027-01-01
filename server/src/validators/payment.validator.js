import { z } from 'zod';

export const createPaymentOrderSchema = z.object({
  kind: z.enum(['visit_escrow', 'owner_subscription']),
  propertyId: z.string().trim().optional(),
  amountInr: z.coerce.number().min(499).max(5000).optional()
});

export const verifyPaymentSchema = z.object({
  orderId: z.string().trim().min(5).max(120),
  paymentId: z.string().trim().min(5).max(120),
  signature: z.string().trim().min(8).max(256)
});
