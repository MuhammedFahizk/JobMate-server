import express from 'express';
import * as uploadController from '../controllers/uploadController.js';
import { protect } from '../middleware/auth.js';
import { uploadAvatar } from '../middleware/upload.js';
import { uploadLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.use(protect);

router.post('/avatar', uploadLimiter, uploadAvatar, uploadController.uploadAvatar);
router.delete('/avatar', uploadController.deleteAvatar);

export default router;
