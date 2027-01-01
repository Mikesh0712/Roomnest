import crypto from 'crypto';
import { Transaction } from '../models/Transaction.js';
import { Property } from '../models/Property.js';
import { User } from '../models/User.js';
import { ServiceBooking } from '../models/ServiceBooking.js';
import { Visit } from '../models/Visit.js';
import { ApiError } from '../utils/apiError.js';
import { recordAudit } from './audit.service.js';

const getRazorpaySecret = () =>
  process.env.RAZORPAY_KEY_SECRET || process.env.JWT_SECRET || 'roomnest_escrow_hmac_secret';

const computeHmacSignature = (orderId, paymentId) =>
  crypto
    .createHmac('sha256', getRazorpaySecret())
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

export const createPaymentOrder = async ({ kind, propertyId, amountInr }, user, req) => {
  const isRazorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

  let finalAmount = 499;
  let platformFeeInr = 49;
  let refundable = true;
  let description = '';
  let propertyRef;

  if (kind === 'visit_escrow') {
    if (!propertyId) {
      throw new ApiError(400, 'propertyId is required for refundable visit escrow hold');
    }
    const prop = await Property.findById(propertyId).select('_id title city locality');
    if (!prop) {
      throw new ApiError(404, 'Property not found');
    }
    propertyRef = prop._id;
    finalAmount = amountInr === 999 ? 999 : 499;
    platformFeeInr = Math.round(finalAmount * 0.1);
    refundable = true;
    description = `Refundable Room-Hold Escrow for ${prop.title} (${prop.locality}, ${prop.city})`;
  } else if (kind === 'owner_subscription') {
    if (!['owner', 'broker', 'admin'].includes(user.role)) {
      throw new ApiError(403, 'Only owner or broker accounts can activate a Verified Partner Badge subscription');
    }
    finalAmount = 1499;
    platformFeeInr = 1499;
    refundable = false;
    description = 'RoomNest Annual Verified Owner Badge & Priority Placement';
  }

  let orderId = `order_rntest_${crypto.randomBytes(8).toString('hex')}`;
  let gateway = 'razorpay_test';

  if (isRazorpayConfigured) {
    try {
      const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: finalAmount * 100,
          currency: 'INR',
          receipt: `rn_${Date.now()}`,
          notes: { kind, userId: String(user._id) }
        })
      });
      if (rzpRes.ok) {
        const rzpData = await rzpRes.json();
        orderId = rzpData.id;
        gateway = process.env.RAZORPAY_KEY_ID.startsWith('rzp_live_') ? 'razorpay_live' : 'razorpay_test';
      }
    } catch {}
  }

  const tx = await Transaction.create({
    user: user._id,
    property: propertyRef,
    orderId,
    kind,
    amountInr: finalAmount,
    platformFeeInr,
    refundable,
    gateway,
    status: 'created',
    description
  });

  // In test mode (when Razorpay client popup isn't live-configured), provide pre-signed test token
  // for deterministic Razorpay test verification without weakening production HMAC check.
  const testPaymentId = `pay_rntest_${crypto.randomBytes(7).toString('hex')}`;
  const testCheckoutHint = !isRazorpayConfigured
    ? {
        paymentId: testPaymentId,
        signature: computeHmacSignature(orderId, testPaymentId)
      }
    : null;

  recordAudit({
    actor: user._id,
    action: 'PAYMENT_ORDER_CREATED',
    entityType: 'Transaction',
    entityId: String(tx._id),
    newValue: { kind, amountInr: finalAmount, orderId },
    req
  });

  return {
    transaction: tx,
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
    testCheckoutHint
  };
};

export const verifyOrderPayment = async ({ orderId, paymentId, signature }, user, req) => {
  const tx = await Transaction.findOne({ orderId });
  if (!tx) {
    throw new ApiError(404, 'Payment order not found');
  }

  if (tx.user.toString() !== user._id.toString() && user.role !== 'admin') {
    throw new ApiError(403, 'Access denied: Order belongs to a different user');
  }

  const expectedSig = computeHmacSignature(orderId, paymentId);
  const sigMatches =
    signature.length === expectedSig.length &&
    crypto.timingSafeEqual(Buffer.from(signature, 'utf8'), Buffer.from(expectedSig, 'utf8'));

  if (!sigMatches) {
    tx.status = 'failed';
    await tx.save();
    throw new ApiError(400, 'Payment signature verification failed');
  }

  tx.paymentId = paymentId;
  tx.signature = signature;
  tx.status = tx.kind === 'visit_escrow' ? 'escrow_held' : 'paid';
  await tx.save();

  if (tx.kind === 'owner_subscription') {
    await User.findByIdAndUpdate(user._id, {
      verificationStatus: 'verified',
      verifiedAt: new Date(),
      verificationNotes: `Verified Partner Badge activated (Order ${orderId})`
    });
  }

  recordAudit({
    actor: user._id,
    action: tx.kind === 'visit_escrow' ? 'ESCROW_HELD' : 'OWNER_SUBSCRIPTION_PAID',
    entityType: 'Transaction',
    entityId: String(tx._id),
    newValue: { orderId, paymentId, amountInr: tx.amountInr, status: tx.status },
    req
  });

  return tx;
};

export const refundEscrowTransaction = async (transactionId, user, req) => {
  const tx = await Transaction.findById(transactionId);
  if (!tx) {
    throw new ApiError(404, 'Transaction not found');
  }

  if (tx.user.toString() !== user._id.toString() && user.role !== 'admin') {
    throw new ApiError(403, 'Access denied: You cannot refund another user’s escrow hold');
  }
  if (!tx.refundable || tx.status !== 'escrow_held') {
    throw new ApiError(400, 'Only active refundable escrow holds can be refunded');
  }

  tx.status = 'refunded';
  tx.refundedAt = new Date();
  await tx.save();

  recordAudit({
    actor: user._id,
    action: 'ESCROW_REFUNDED',
    entityType: 'Transaction',
    entityId: String(tx._id),
    newValue: { amountInr: tx.amountInr, orderId: tx.orderId },
    req
  });

  return tx;
};

export const getUserTransactions = async (user) => {
  return await Transaction.find({ user: user._id })
    .populate('property', 'title city locality monthlyRent')
    .sort({ createdAt: -1 })
    .lean();
};

export const getUnitEconomicsSummary = async () => {
  const [txs, serviceBookings, totalProperties, verifiedProperties, totalVisits] = await Promise.all([
    Transaction.find({}).lean(),
    ServiceBooking.find({}).lean(),
    Property.countDocuments(),
    Property.countDocuments({ verificationStatus: 'verified' }),
    Visit.countDocuments()
  ]);

  const activeEscrowCount = txs.filter(t => t.kind === 'visit_escrow' && t.status === 'escrow_held').length;
  const escrowVolumeInr = txs
    .filter(t => t.kind === 'visit_escrow' && t.status === 'escrow_held')
    .reduce((sum, t) => sum + (t.amountInr || 0), 0);
  const refundedCount = txs.filter(t => t.status === 'refunded').length;

  const subscriptionRevenueInr = txs
    .filter(t => t.kind === 'owner_subscription' && t.status === 'paid')
    .reduce((sum, t) => sum + (t.amountInr || 0), 0);

  const affiliateRevenueInr = serviceBookings.reduce(
    (sum, b) => sum + (b.affiliateCommissionInr || 0),
    0
  );
  const affiliateGmvInr = serviceBookings.reduce(
    (sum, b) => sum + (b.quotedAmountInr || 0),
    0
  );

  const netPlatformRevenueInr =
    subscriptionRevenueInr +
    affiliateRevenueInr +
    txs
      .filter(t => t.kind === 'visit_escrow' && t.status === 'escrow_held')
      .reduce((sum, t) => sum + (t.platformFeeInr || 0), 0);

  return {
    totalProperties,
    verifiedProperties,
    totalVisits,
    activeEscrowCount,
    escrowVolumeInr,
    refundedCount,
    subscriptionCount: txs.filter(t => t.kind === 'owner_subscription' && t.status === 'paid').length,
    subscriptionRevenueInr,
    serviceBookingsCount: serviceBookings.length,
    affiliateGmvInr,
    affiliateRevenueInr,
    netPlatformRevenueInr
  };
};
