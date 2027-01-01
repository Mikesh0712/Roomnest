import * as rlChatbotService from '../services/rlChatbot.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const chat = async (req, res, next) => {
  try {
    const result = await rlChatbotService.processChatMessage(req.body);
    return sendSuccess(res, 200, 'RL Concierge response generated', result);
  } catch (error) {
    next(error);
  }
};

export const feedback = async (req, res, next) => {
  try {
    const result = await rlChatbotService.recordRlFeedback(req.body);
    return sendSuccess(res, 200, 'RL policy Q-table updated', result);
  } catch (error) {
    next(error);
  }
};

export const telemetry = async (req, res, next) => {
  try {
    const result = await rlChatbotService.getTelemetrySummary();
    return sendSuccess(res, 200, 'RL telemetry retrieved', result);
  } catch (error) {
    next(error);
  }
};
