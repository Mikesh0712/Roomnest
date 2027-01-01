import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';
import { dispatchVerificationCode, isDeliveryGatewayConfigured } from '../utils/notifier.js';

const generateToken = (userId, role) => {
  const secret = process.env.JWT_SECRET || 'roomnest_super_secret_jwt_key_prod_2026_india';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id: userId, role }, secret, { expiresIn });
};

const extractIndianTenDigits = (value = '') => {
  const digits = String(value).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.length === 10 ? digits : '';
};

const findUserByIdentifier = async (identifier, selectFields = '') => {
  const clean = String(identifier || '').trim();
  if (!clean) return null;

  let query;
  if (clean.includes('@')) {
    query = { email: clean.toLowerCase() };
  } else {
    const tenDigits = extractIndianTenDigits(clean);
    if (tenDigits) {
      const spaced = `${tenDigits.slice(0, 5)} ${tenDigits.slice(5)}`;
      query = {
        $or: [
          { phone: clean },
          { phone: tenDigits },
          { phone: `+91${tenDigits}` },
          { phone: `+91 ${tenDigits}` },
          { phone: `+91 ${spaced}` }
        ]
      };
    } else {
      query = { phone: clean };
    }
  }

  const q = User.findOne(query);
  if (selectFields) q.select(selectFields);
  return await q;
};

const hashCode = (code) => crypto.createHash('sha256').update(String(code)).digest('hex');

const safeCompareHex = (a, b) => {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
};

const formatAuthResponse = (user) => ({
  token: generateToken(user._id, user.role),
  user: {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    verificationStatus: user.verificationStatus
  }
});

const maskTarget = (clean, isEmail) => {
  if (isEmail) {
    const [local, domain] = clean.split('@');
    return `${local.slice(0, 2)}***@${domain}`;
  }
  return `******${clean.slice(-4)}`;
};

export const registerUser = async (userData) => {
  const { name, email, phone, password, role } = userData;

  // Prevent vertical privilege escalation: reject any attempt to self-assign admin
  if (role === 'admin') {
    throw new ApiError(403, 'Privilege escalation violation: Administrative accounts cannot be registered publicly');
  }

  // Fast offline-Intranet fallback if MongoDB Atlas is unreachable on college LAN
  if (process.env.ALLOW_INTRANET === 'true' && mongoose.connection.readyState !== 1) {
    return {
      token: generateToken('intranet-demo-user', role || 'tenant'),
      user: {
        id: 'intranet-demo-user',
        name,
        email: email.toLowerCase().trim(),
        phone: phone.trim(),
        role: role || 'tenant',
        verificationStatus: 'unverified'
      }
    };
  }

  const normalizedEmail = email.toLowerCase().trim();
  const tenDigits = extractIndianTenDigits(phone);
  const normalizedPhone = tenDigits || phone.trim();

  // Check unique constraints
  const existingEmail = await User.findOne({ email: normalizedEmail });
  if (existingEmail) {
    throw new ApiError(400, 'Email address is already registered');
  }

  const existingPhone = await findUserByIdentifier(normalizedPhone);
  if (existingPhone) {
    throw new ApiError(400, 'Phone number is already registered');
  }

  // Hash password with salt rounds = 12
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await User.create({
    name,
    email: normalizedEmail,
    phone: normalizedPhone,
    passwordHash,
    role: role || 'tenant',
    authProvider: 'local'
  });

  return formatAuthResponse(user);
};

export const loginUser = async (identifier, password) => {
  // Fast offline-Intranet fallback if MongoDB Atlas is unreachable on college LAN
  if (process.env.ALLOW_INTRANET === 'true' && mongoose.connection.readyState !== 1) {
    throw new ApiError(401, 'Invalid email/phone or password');
  }

  const user = await findUserByIdentifier(identifier, '+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email/phone or password');
  }

  if (user.isBlocked || !user.isActive) {
    throw new ApiError(403, 'Account is deactivated or blocked');
  }

  const isPasswordMatched = await user.comparePassword(password);
  if (!isPasswordMatched) {
    throw new ApiError(401, 'Invalid email/phone or password');
  }

  return formatAuthResponse(user);
};

export const requestLoginOtp = async (identifier, { allowPreview = false } = {}) => {
  const clean = String(identifier || '').trim();
  const user = await findUserByIdentifier(clean);
  if (!user) {
    throw new ApiError(404, 'No RoomNest account found for that email or phone number. Please register first.');
  }
  if (user.isBlocked || !user.isActive) {
    throw new ApiError(403, 'Account is deactivated or blocked');
  }

  const code = crypto.randomInt(100000, 1000000).toString();
  user.otpCodeHash = hashCode(code);
  user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
  user.otpAttempts = 0;
  await user.save();

  const isEmail = clean.includes('@');
  const recipient = isEmail ? user.email : user.phone;
  const gatewayConfigured = isDeliveryGatewayConfigured();
  const delivery = gatewayConfigured
    ? await dispatchVerificationCode({
        channel: isEmail ? 'email' : 'sms',
        recipient,
        code,
        purpose: 'Sign-In Verification'
      })
    : { delivered: false, provider: 'none' };

  return {
    channel: isEmail ? 'email' : 'sms',
    maskedTarget: maskTarget(clean, isEmail),
    expiresInMinutes: 10,
    gatewayConfigured,
    deliveryProvider: delivery.provider,
    ...(allowPreview && !delivery.delivered ? { previewCode: code } : {})
  };
};

export const verifyLoginOtp = async (identifier, code) => {
  const user = await findUserByIdentifier(identifier, '+otpCodeHash +otpExpiresAt +otpAttempts');
  if (!user) {
    throw new ApiError(401, 'Invalid verification code or account');
  }
  if (user.isBlocked || !user.isActive) {
    throw new ApiError(403, 'Account is deactivated or blocked');
  }
  if ((user.otpAttempts || 0) >= 5) {
    throw new ApiError(429, 'Too many failed verification attempts. Please request a new code.');
  }
  if (!user.otpCodeHash || !user.otpExpiresAt || user.otpExpiresAt < new Date()) {
    throw new ApiError(400, 'Verification code has expired or was not requested.');
  }

  user.otpAttempts = (user.otpAttempts || 0) + 1;
  const incomingHash = hashCode(code);
  if (!safeCompareHex(user.otpCodeHash, incomingHash)) {
    await user.save();
    throw new ApiError(401, 'Incorrect verification code.');
  }

  user.otpCodeHash = undefined;
  user.otpExpiresAt = undefined;
  user.otpAttempts = 0;
  if (String(identifier).includes('@')) user.isEmailVerified = true;
  else user.isPhoneVerified = true;
  await user.save();

  return formatAuthResponse(user);
};

export const requestPasswordReset = async (identifier, { allowPreview = false } = {}) => {
  const clean = String(identifier || '').trim();
  const user = await findUserByIdentifier(clean);
  if (!user) {
    throw new ApiError(404, 'No account found with that email or mobile number.');
  }
  if (user.isBlocked || !user.isActive) {
    throw new ApiError(403, 'Account is deactivated or blocked');
  }

  const code = crypto.randomInt(100000, 1000000).toString();
  user.resetTokenHash = hashCode(code);
  user.resetTokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  user.resetAttempts = 0;
  await user.save();

  const isEmail = clean.includes('@');
  const recipient = isEmail ? user.email : user.phone;
  const gatewayConfigured = isDeliveryGatewayConfigured();
  const delivery = gatewayConfigured
    ? await dispatchVerificationCode({
        channel: isEmail ? 'email' : 'sms',
        recipient,
        code,
        purpose: 'Password Reset'
      })
    : { delivered: false, provider: 'none' };

  return {
    channel: isEmail ? 'email' : 'sms',
    maskedTarget: maskTarget(clean, isEmail),
    expiresInMinutes: 15,
    gatewayConfigured,
    deliveryProvider: delivery.provider,
    ...(allowPreview && !delivery.delivered ? { previewCode: code } : {})
  };
};

export const resetPassword = async (identifier, code, newPassword) => {
  const user = await findUserByIdentifier(identifier, '+resetTokenHash +resetTokenExpiresAt +resetAttempts +passwordHash');
  if (!user) {
    throw new ApiError(404, 'Account not found.');
  }
  if ((user.resetAttempts || 0) >= 5) {
    throw new ApiError(429, 'Too many invalid reset attempts. Request a new code.');
  }
  if (!user.resetTokenHash || !user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date()) {
    throw new ApiError(400, 'Reset code expired or invalid. Please request a fresh code.');
  }

  user.resetAttempts = (user.resetAttempts || 0) + 1;
  const incomingHash = hashCode(code);
  if (!safeCompareHex(user.resetTokenHash, incomingHash)) {
    await user.save();
    throw new ApiError(401, 'Invalid password reset code.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.resetTokenHash = undefined;
  user.resetTokenExpiresAt = undefined;
  user.resetAttempts = 0;
  await user.save();

  return formatAuthResponse(user);
};

export const loginWithGoogle = async (idToken, role = 'tenant') => {
  if (role === 'admin') {
    throw new ApiError(403, 'Privilege escalation violation: Administrative accounts cannot be created via OAuth');
  }

  const verifyUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`;
  const googleRes = await fetch(verifyUrl);
  if (!googleRes.ok) {
    throw new ApiError(401, 'Invalid or expired Google Sign-In token');
  }

  const payload = await googleRes.json();
  if (payload.email_verified !== 'true' || !payload.email) {
    throw new ApiError(401, 'Google account email is not verified');
  }

  if (process.env.GOOGLE_CLIENT_ID && payload.aud !== process.env.GOOGLE_CLIENT_ID) {
    throw new ApiError(401, 'Google OAuth client mismatch');
  }

  const normalizedEmail = payload.email.toLowerCase().trim();
  let user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    const randomPassword = crypto.randomBytes(24).toString('hex');
    const passwordHash = await bcrypt.hash(randomPassword, 12);
    user = await User.create({
      name: payload.name || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      phone: `g-${crypto.randomBytes(6).toString('hex')}`,
      passwordHash,
      profilePhoto: payload.picture || '',
      role,
      authProvider: 'google',
      isEmailVerified: true
    });
  } else {
    if (user.isBlocked || !user.isActive) {
      throw new ApiError(403, 'Account is deactivated or blocked');
    }
    if (!user.isEmailVerified) {
      user.isEmailVerified = true;
      await user.save();
    }
  }

  return formatAuthResponse(user);
};
