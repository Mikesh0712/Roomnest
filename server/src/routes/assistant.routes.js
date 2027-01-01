import express from 'express';
import * as assistantController from '../controllers/assistant.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { assistantChatSchema, assistantFeedbackSchema } from '../validators/assistant.validator.js';

const router = express.Router();

router.post('/chat', validate(assistantChatSchema), assistantController.chat);
router.post('/feedback', validate(assistantFeedbackSchema), assistantController.feedback);
router.get('/telemetry', assistantController.telemetry);

export default router;
