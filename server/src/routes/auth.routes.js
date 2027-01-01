import express from 'express';
import * as authController from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { authLimiter } from '../middleware/rateLimiter.middleware.js';
import {
  registerSchema,
  loginSchema,
  otpRequestSchema,
  otpVerifySchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  googleLoginSchema
} from '../validators/auth.validator.js';

const router = express.Router();

router.get('/providers', authController.getProviders);
router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/otp/request', authLimiter, validate(otpRequestSchema), authController.requestOtp);
router.post('/otp/verify', authLimiter, validate(otpVerifySchema), authController.verifyOtp);
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), authController.resetPassword);
router.post('/google', authLimiter, validate(googleLoginSchema), authController.googleLogin);
router.get('/me', authMiddleware, authController.getMe);

export default router;
