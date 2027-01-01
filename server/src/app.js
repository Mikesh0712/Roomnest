import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './docs/swaggerDef.js';
import { errorHandler } from './middleware/error.middleware.js';
import { apiLimiter } from './middleware/rateLimiter.middleware.js';
import { sanitizeMiddleware } from './middleware/sanitize.middleware.js';

// Route Imports
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import propertyRoutes from './routes/property.routes.js';
import locationRoutes from './routes/location.routes.js';
import serviceRoutes from './routes/service.routes.js';
import mediaRoutes from './routes/media.routes.js';
import enquiryRoutes from './routes/enquiry.routes.js';
import visitRoutes from './routes/visit.routes.js';
import reviewRoutes from './routes/review.routes.js';
import wishlistRoutes from './routes/wishlist.routes.js';
import reportRoutes from './routes/report.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import adminRoutes from './routes/admin.routes.js';
import intranetAuditRoutes from './routes/intranetAudit.routes.js';
import assistantRoutes from './routes/assistant.routes.js';
import forumRoutes from './routes/forum.routes.js';
import paymentRoutes from './routes/payment.routes.js';

const app = express();

// Security Middlewares
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://unpkg.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
      connectSrc: ["'self'", 'https:', 'http:']
    }
  }
}));

// Configurable CORS origins for production, Vercel previews, and local development
const normalizeOrigin = (val = '') => String(val).trim().replace(/\/+$/, '');
const defaultAllowedOrigins = [
  process.env.CLIENT_URL,
  'https://roomnest.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173'
].filter(Boolean).map(normalizeOrigin);

const envAllowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(normalizeOrigin).filter(Boolean)
  : [];

const allowedOrigins = Array.from(new Set([...defaultAllowedOrigins, ...envAllowedOrigins]));

const isRoomNestVercelOrigin = (origin = '') => {
  try {
    const clean = normalizeOrigin(origin);
    return /^https:\/\/roomnest(-[a-z0-9-]+)?\.vercel\.app$/i.test(clean);
  } catch {
    return false;
  }
};

const isPrivateLanOrigin = (origin) => {
  try {
    const { hostname, protocol } = new URL(origin);
    if (protocol !== 'http:' && protocol !== 'https:') return false;
    if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
    // RFC1918 private IPv4 intranet ranges: 10.x.x.x, 172.16-31.x.x, 192.168.x.x
    if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
    if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
    const match172 = hostname.match(/^172\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/);
    if (match172 && Number(match172[1]) >= 16 && Number(match172[1]) <= 31) return true;
    return false;
  } catch {
    return false;
  }
};

app.use(cors({
  origin: (origin, callback) => {
    const cleanOrigin = normalizeOrigin(origin);
    const intranetAllowed = process.env.ALLOW_INTRANET === 'true' && isPrivateLanOrigin(cleanOrigin);
    // Allow non-browser requests, local file origin, RoomNest Vercel domains, intranet LAN (when enabled), or matched origins
    if (
      !origin ||
      origin === 'null' ||
      intranetAllowed ||
      isRoomNestVercelOrigin(cleanOrigin) ||
      allowedOrigins.includes(cleanOrigin) ||
      allowedOrigins.includes('*')
    ) {
      callback(null, true);
    } else {
      callback(new Error(`CORS blocked for origin: ${origin}`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset', 'Retry-After']
}));

// Live Intranet Request Monitor (prints Client IP & defensive HTTP status in terminal during demo)
if (process.env.ALLOW_INTRANET === 'true') {
  app.use((req, res, next) => {
    const start = Date.now();
    const rawIp = req.socket?.remoteAddress || req.ip || 'unknown';
    const clientIp = rawIp.replace(/^::ffff:/, '');
    res.on('finish', () => {
      const ms = Date.now() - start;
      const tag = res.statusCode === 429 ? 'BLOCKED-429'
        : res.statusCode === 413 ? 'BLOCKED-413'
        : res.statusCode === 403 ? 'BLOCKED-403'
        : res.statusCode === 400 ? 'REJECTED-400'
        : `HTTP-${res.statusCode}`;
      console.log(`[INTRANET AUDIT] Client IP: ${clientIp} | ${req.method} ${req.originalUrl} -> ${tag} (${ms}ms)`);
    });
    next();
  });
}

// Buffer overflow / DoS protection: limit standard JSON payload size to 100kb
app.use(express.json({ limit: '100kb' }));

// NoSQL query selector injection mitigation ($gt, $ne, etc.)
app.use(mongoSanitize());

// Global XSS and Injection input sanitization
app.use(sanitizeMiddleware);

// Global API Rate Limiter
app.use('/api/', apiLimiter);

// API Documentation
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Root & API Welcome endpoint
app.get(['/', '/api'], (req, res) => {
  res.json({
    success: true,
    message: 'RoomNest Backend Production REST API is active',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      docs: '/api/docs',
      properties: '/api/properties',
      auth: '/api/auth'
    },
    frontend: 'https://roomnest.vercel.app'
  });
});

// Health check & runtime metrics endpoint
app.get('/api/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({
    success: true,
    message: 'RoomNest Production REST API is healthy',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    version: '1.1.0'
  });
});

// Strict no-store confidentiality header on auth and admin APIs
app.use(['/api/auth', '/api/admin'], (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  next();
});

// API Routes Mount
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/visits', visitRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/forum', forumRoutes);
app.use('/api/payments', paymentRoutes);

// Intranet Security Audit Endpoints (ONLY mounted when ALLOW_INTRANET=true, never in cloud prod)
if (process.env.ALLOW_INTRANET === 'true') {
  app.use('/api/intranet-audit', intranetAuditRoutes);
}

// Centralized Error Handler
app.use(errorHandler);

export default app;
