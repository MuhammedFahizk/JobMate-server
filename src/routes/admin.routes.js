import express from 'express';
import * as adminController from '../controllers/adminController.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, restrictTo('admin'));

router.get('/dashboard', adminController.getDashboardStats);
router.get('/candidates', adminController.getCandidates);
router.get('/candidates/:id', adminController.getCandidate);
router.patch('/candidates/:id/status', adminController.updateCandidateStatus);
router.delete('/candidates/:id', adminController.deactivateCandidate);

export default router;
