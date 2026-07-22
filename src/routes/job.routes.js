import express from 'express';
import * as jobController from '../controllers/jobController.js';
import * as appController from '../controllers/applicationController.js';
import { protect, restrictTo, optionalAuth } from '../middleware/auth.js';
import { createJobRules, updateJobRules } from '../validators/job.validators.js';
import { validate } from '../validators/auth.validators.js';

const router = express.Router();

// ── Public ────────────────────────────────────────────────
router.get('/latest', optionalAuth, jobController.getLatestJobs);
router.get('/', optionalAuth, jobController.getJobs);
router.get('/:id', jobController.getJob);

// ── Candidate: apply ──────────────────────────────────────
router.post('/:jobId/apply', protect, restrictTo('candidate'), appController.applyToJob);
router.patch('/:jobId/whatsapp-click', protect, restrictTo('candidate'), appController.trackWhatsApp);

// ── Admin only ────────────────────────────────────────────
router.use(protect, restrictTo('admin'));
router.get('/admin/all', jobController.getAllJobsAdmin);
router.get('/admin/:slug', jobController.getJobBySlugAdmin);
router.post('/', createJobRules, validate, jobController.createJob);
router.patch('/:id', updateJobRules, validate, jobController.updateJob);
router.delete('/:id', jobController.deleteJob);
router.get('/:jobId/applications', appController.getApplicationsByJob);

export default router;
