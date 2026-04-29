import { Router } from 'express';
import * as commitController from '../controllers/commit.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

// GET /commits/:hash — standalone commit lookup by hash
router.get('/:hash', protect, commitController.getCommitByHash);

export default router;
