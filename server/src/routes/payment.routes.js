import express from 'express';
import * as paymentController from '../controllers/payment.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { roleMiddleware } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { writeLimiter } from '../middleware/rateLimiter.middleware.js';
import { createPaymentOrderSchema, verifyPaymentSchema } from '../validators/payment.validator.js';

const router = express.Router();

router.use(authMiddleware);

router.post('/create-order', writeLimiter, validate(createPaymentOrderSchema), paymentController.createOrder);
router.post('/verify', writeLimiter, validate(verifyPaymentSchema), paymentController.verifyPayment);
router.post('/:id/refund', writeLimiter, paymentController.refundEscrow);
router.get('/my', paymentController.getMyTransactions);
router.get('/unit-economics', roleMiddleware('owner', 'broker', 'admin'), paymentController.getUnitEconomics);

export default router;
