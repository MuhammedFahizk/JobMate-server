import express from 'express';
import * as authController from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { authLimiter, refreshLimiter } from '../middleware/rateLimiter.js';
import {
  registerRules,
  loginRules,
  forgotPasswordRules,
  resetPasswordRules,
  updatePasswordRules,
  validate,
} from '../validators/auth.validators.js';

const router = express.Router();

// ── Public ────────────────────────────────────────────────
router.post('/register', authLimiter, registerRules, validate, authController.register);
router.post('/login', authLimiter, loginRules, validate, authController.login);
router.post('/forgot-password', authLimiter, forgotPasswordRules, validate, authController.forgotPassword);
router.post('/reset-password', authLimiter, resetPasswordRules, validate, authController.resetPassword);
router.post('/refresh', refreshLimiter, authController.refresh);
router.post('/logout', authController.logout);
router.post('/admin/login', authLimiter, loginRules, validate, authController.adminLogin);

// ── Protected ─────────────────────────────────────────────
router.use(protect);
router.post('/logout-all', authController.logoutAll);
router.get('/me', authController.getMe);
router.patch('/update-me', authController.updateMe);
router.patch('/update-password', updatePasswordRules, validate, authController.updatePassword);
router.delete('/delete-me', authController.deleteMe);

export default router;
