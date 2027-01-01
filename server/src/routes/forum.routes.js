import express from 'express';
import * as forumController from '../controllers/forum.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { writeLimiter } from '../middleware/rateLimiter.middleware.js';
import { createForumPostSchema } from '../validators/forum.validator.js';

const router = express.Router();

router.get('/', forumController.getForumPosts);
router.post('/', writeLimiter, validate(createForumPostSchema), forumController.createForumPost);
router.delete('/:id', authMiddleware, forumController.deleteForumPost);

export default router;
