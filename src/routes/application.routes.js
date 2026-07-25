import express from 'express';
import * as appController from '../controllers/applicationController.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/my', restrictTo('candidate'), appController.getMyApplications);
router.post('/:jobId', restrictTo('candidate'), appController.applyToJob);
router.get('/', restrictTo('admin'), appController.getAllApplications);
router.patch('/:id/status', restrictTo('admin'), appController.updateApplicationStatus);

export default router;
