import * as authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { recordAudit } from '../services/audit.service.js';

export const register = async (req, res, next) => {
  try {
    const result = await authService.registerUser(req.body);
    recordAudit({
      actor: result.user?.id,
      action: 'REGISTER_SUCCESS',
      entityType: 'User',
      entityId: result.user?.id || 'new',
      newValue: { role: result.user?.role, email: result.user?.email },
      req
    });
    return sendSuccess(res, 201, 'User registered successfully', result);
  } catch (error) {
    recordAudit({
      action: 'REGISTER_FAILED',
      entityType: 'User',
      entityId: req.body?.email || 'unknown',
      newValue: { reason: error.message, attemptedRole: req.body?.role },
      req
    });
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    const result = await authService.loginUser(identifier, password);
    recordAudit({
      actor: result.user?.id,
      action: 'LOGIN_SUCCESS',
      entityType: 'User',
      entityId: result.user?.id || identifier,
      req
    });
    return sendSuccess(res, 200, 'Login successful', result);
  } catch (error) {
    recordAudit({
      action: 'LOGIN_FAILED',
      entityType: 'User',
      entityId: req.body?.identifier || 'unknown',
      newValue: { reason: error.message },
      req
    });
    next(error);
  }
};

const isLocalPreviewAllowed = (req) => {
  if (process.env.OTP_PREVIEW_MODE === 'true' || process.env.ALLOW_INTRANET === 'true') return true;
  const host = (req.hostname || req.headers.host || '').toLowerCase();
  return host.startsWith('localhost') || host.startsWith('127.0.0.1');
};

export const getProviders = async (req, res) => {
  return sendSuccess(res, 200, 'Auth provider configuration', {
    googleOAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID),
    googleClientId: process.env.GOOGLE_CLIENT_ID || '',
    otpEnabled: true,
    forgotPasswordEnabled: true
  });
};

export const requestOtp = async (req, res, next) => {
  try {
    const result = await authService.requestLoginOtp(req.body.identifier, {
      allowPreview: isLocalPreviewAllowed(req)
    });
    recordAudit({
      action: 'OTP_REQUESTED',
      entityType: 'User',
      entityId: req.body.identifier,
      newValue: { channel: result.channel },
      req
    });
    return sendSuccess(res, 200, 'Verification code generated', result);
  } catch (error) {
    next(error);
  }
};

export const verifyOtp = async (req, res, next) => {
  try {
    const result = await authService.verifyLoginOtp(req.body.identifier, req.body.code);
    recordAudit({
      actor: result.user?.id,
      action: 'OTP_LOGIN_SUCCESS',
      entityType: 'User',
      entityId: result.user?.id || req.body.identifier,
      req
    });
    return sendSuccess(res, 200, 'OTP login successful', result);
  } catch (error) {
    recordAudit({
      action: 'OTP_LOGIN_FAILED',
      entityType: 'User',
      entityId: req.body?.identifier || 'unknown',
      newValue: { reason: error.message },
      req
    });
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const result = await authService.requestPasswordReset(req.body.identifier, {
      allowPreview: isLocalPreviewAllowed(req)
    });
    recordAudit({
      action: 'PASSWORD_RESET_REQUESTED',
      entityType: 'User',
      entityId: req.body.identifier,
      newValue: { channel: result.channel },
      req
    });
    return sendSuccess(res, 200, 'Password reset code generated', result);
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const result = await authService.resetPassword(
      req.body.identifier,
      req.body.code,
      req.body.newPassword
    );
    recordAudit({
      actor: result.user?.id,
      action: 'PASSWORD_RESET_SUCCESS',
      entityType: 'User',
      entityId: result.user?.id || req.body.identifier,
      req
    });
    return sendSuccess(res, 200, 'Password reset successful', result);
  } catch (error) {
    recordAudit({
      action: 'PASSWORD_RESET_FAILED',
      entityType: 'User',
      entityId: req.body?.identifier || 'unknown',
      newValue: { reason: error.message },
      req
    });
    next(error);
  }
};

export const googleLogin = async (req, res, next) => {
  try {
    const result = await authService.loginWithGoogle(req.body.idToken, req.body.role);
    recordAudit({
      actor: result.user?.id,
      action: 'GOOGLE_LOGIN_SUCCESS',
      entityType: 'User',
      entityId: result.user?.id || 'google',
      req
    });
    return sendSuccess(res, 200, 'Google login successful', result);
  } catch (error) {
    recordAudit({
      action: 'GOOGLE_LOGIN_FAILED',
      entityType: 'User',
      entityId: 'google',
      newValue: { reason: error.message },
      req
    });
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    return sendSuccess(res, 200, 'Current user retrieved successfully', req.user);
  } catch (error) {
    next(error);
  }
};
