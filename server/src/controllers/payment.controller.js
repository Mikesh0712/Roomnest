import * as paymentService from '../services/payment.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const createOrder = async (req, res, next) => {
  try {
    const result = await paymentService.createPaymentOrder(req.body, req.user, req);
    return sendSuccess(res, 201, 'Payment order initialized', result);
  } catch (error) {
    next(error);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    const tx = await paymentService.verifyOrderPayment(req.body, req.user, req);
    return sendSuccess(res, 200, 'Payment verified successfully', tx);
  } catch (error) {
    next(error);
  }
};

export const refundEscrow = async (req, res, next) => {
  try {
    const tx = await paymentService.refundEscrowTransaction(req.params.id, req.user, req);
    return sendSuccess(res, 200, 'Escrow hold refunded successfully', tx);
  } catch (error) {
    next(error);
  }
};

export const getMyTransactions = async (req, res, next) => {
  try {
    const list = await paymentService.getUserTransactions(req.user);
    return sendSuccess(res, 200, 'Transactions retrieved', list);
  } catch (error) {
    next(error);
  }
};

export const getUnitEconomics = async (req, res, next) => {
  try {
    const metrics = await paymentService.getUnitEconomicsSummary();
    return sendSuccess(res, 200, 'Unit economics retrieved', metrics);
  } catch (error) {
    next(error);
  }
};
