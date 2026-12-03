import { sanitizePayload } from '../utils/sanitize.js';

/**
 * Global input sanitization middleware
 * Sanitizes req.body, req.query, and req.params against XSS and injection payloads.
 */
export const sanitizeMiddleware = (req, res, next) => {
  const trackChanges = process.env.ALLOW_INTRANET === 'true';
  const beforeBody = trackChanges && req.body ? JSON.stringify(req.body) : null;
  const beforeQuery = trackChanges && req.query ? JSON.stringify(req.query) : null;

  if (req.body && typeof req.body === 'object') {
    req.body = sanitizePayload(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizePayload(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizePayload(req.params);
  }

  if (trackChanges) {
    const afterBody = req.body ? JSON.stringify(req.body) : null;
    const afterQuery = req.query ? JSON.stringify(req.query) : null;
    req.xssSanitizedDetected = (beforeBody !== afterBody) || (beforeQuery !== afterQuery);
  }
  next();
};

