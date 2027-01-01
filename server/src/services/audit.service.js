/**
 * AAA Accounting & Audit Logging Service
 * Records authentication events, privilege enforcement, and state changes to MongoDB AuditLog
 * non-blockingly so critical request latency stays unaffected.
 */

import mongoose from 'mongoose';
import { AuditLog } from '../models/AuditLog.js';

export const recordAudit = ({ actor = null, action, entityType, entityId = 'system', oldValue = null, newValue = null, req = null }) => {
  if (mongoose.connection.readyState !== 1) return;

  const rawIp = req?.socket?.remoteAddress || req?.ip || '';
  const ipAddress = String(rawIp).replace(/^::ffff:/, '');

  AuditLog.create({
    actor: actor || undefined,
    action,
    entityType,
    entityId: String(entityId),
    oldValue,
    newValue,
    ipAddress
  }).catch((err) => {
    if (process.env.NODE_ENV !== 'test') {
      console.error('[AuditLog Write Error]:', err.message);
    }
  });
};
