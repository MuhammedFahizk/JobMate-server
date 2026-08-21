import User from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import Email from '../utils/email.js';
import crypto from 'crypto';
import {
  signAccessToken,
  signRefreshToken,
  hashToken,
  verifyRefreshToken,
  setRefreshCookie,
  clearRefreshCookie,
  getRefreshExpiryDate,
} from '../utils/tokenUtils.js';

// ─────────────────────────────────────────────────────────
// Internal: issue both tokens + write/replace the session
// document in the RefreshToken collection.
//
// Flow on every login / refresh:
//   1. Sign new access token  (15 min, in body)
//   2. Sign new refresh token (7 days, in httpOnly cookie)
//   3. Hash refresh token → upsert into RefreshToken collection
//   4. Bump family counter on that session document
// ─────────────────────────────────────────────────────────
const issueTokens = async (user, statusCode, req, res, existingSession = null) => {
  const newFamily = existingSession ? existingSession.family + 1 : 1;

  const accessToken = signAccessToken(user._id, user.role);
  const refreshToken = signRefreshToken(user._id, newFamily);

  const sessionData = {
    user: user._id,
    tokenHash: hashToken(refreshToken),
    family: newFamily,
    userAgent: req.headers['user-agent'] || null,
    ip: req.ip || req.connection?.remoteAddress || null,
    expiresAt: getRefreshExpiryDate(),
  };

  if (existingSession) {
    // Rotation — replace the old session doc with the new token data.
    // Reusing the same _id keeps this a single logical session.
    await RefreshToken.findByIdAndUpdate(existingSession._id, sessionData);
  } else {
    // Fresh login — new session document
    await RefreshToken.create(sessionData);
  }

  setRefreshCookie(res, refreshToken, req);

  user.password = undefined;
  user.isActive = undefined;

  res.status(statusCode).json({
    status: 'success',
    accessToken,
    data: {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      }
    },
  });
}

// ── Register ──────────────────────────────────────────────
export const register = catchAsync(async (req, res, next) => {
  const { name, email, phone, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError('Email already registered.', 400));
  }

  const newUser = await User.create({ name, email, phone, password, role: 'candidate' });

  try {
    const url = `${process.env.CLIENT_URL || 'http://localhost:3000'}/dashboard`;
    new Email(newUser, url).sendWelcome().catch(err => {
      console.error('Failed to send welcome email:', err);
    });
  } catch (err) {
    console.error('Error initiating welcome email:', err);
  }

  await issueTokens(newUser, 201, req, res);
});

// ── Login ─────────────────────────────────────────────────
export const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.correctPassword(password, user.password))) {
    return next(new AppError('Incorrect email or password.', 401));
  }

  try {
    const ip = req.ip || req.connection?.remoteAddress;
    const userAgent = req.headers['user-agent'];
    new Email(user).sendLoginAlert(ip, userAgent).catch(err => {
      console.error('Failed to send login alert email:', err);
    });
  } catch (err) {
    console.error('Error initiating login alert email:', err);
  }

  await issueTokens(user, 200, req, res);
});

// ── Refresh ───────────────────────────────────────────────
export const refresh = catchAsync(async (req, res, next) => {
  const incomingRefreshToken = req.cookies?.refreshToken;
  console.log(req.headers.cookie);
  console.log(req.cookies);

  if (!incomingRefreshToken) {
    return next(new AppError('No refresh token. Please log in again.', 401));
  }

  let decoded;
  try {
    decoded = await verifyRefreshToken(incomingRefreshToken);
  } catch {
    clearRefreshCookie(res);
    return next(new AppError('Refresh token invalid or expired. Please log in again.', 401));
  }

  if (decoded.type !== 'refresh') {
    clearRefreshCookie(res);
    return next(new AppError('Invalid token type.', 401));
  }

  const incomingHash = hashToken(incomingRefreshToken);

  // Look up session by hash — this is the source of truth, not the user doc
  const session = await RefreshToken.findOne({ user: decoded.id, tokenHash: incomingHash });

  if (!session) {
    // ── REUSE DETECTED ────────────────────────────────────
    // Token hash not found = either expired/already rotated/never existed,
    // or a stolen token is being replayed after the real rotation happened.
    // Safest response: wipe ALL sessions for this user.
    await RefreshToken.deleteMany({ user: decoded.id });
    clearRefreshCookie(res);
    return next(
      new AppError(
        'Security alert: refresh token reuse detected. All sessions have been terminated. Please log in again.',
        401
      )
    );
  }

  if (decoded.family !== session.family) {
    // Family mismatch — extra paranoia check
    await RefreshToken.deleteMany({ user: decoded.id });
    clearRefreshCookie(res);
    return next(new AppError('Token family mismatch. Please log in again.', 401));
  }

  const user = await User.findById(decoded.id).select('+isActive');
  if (!user) {
    await RefreshToken.deleteOne({ _id: session._id });
    clearRefreshCookie(res);
    return next(new AppError('Account no longer exists.', 401));
  }

  // All checks passed — rotate tokens, reusing this session's _id
  await issueTokens(user, 200, req, res, session);
});

// ── Logout ────────────────────────────────────────────────
export const logout = catchAsync(async (req, res, next) => {
  const incomingRefreshToken = req.cookies?.refreshToken;

  if (incomingRefreshToken) {
    const incomingHash = hashToken(incomingRefreshToken);
    // Delete just this one session — other devices stay logged in
    await RefreshToken.deleteOne({ tokenHash: incomingHash });
  }

  clearRefreshCookie(res);
  res.status(200).json({ status: 'success', message: 'Logged out successfully.' });
});

// ── Logout all devices ────────────────────────────────────
export const logoutAll = catchAsync(async (req, res, next) => {
  await RefreshToken.deleteMany({ user: req.user.id });
  clearRefreshCookie(res);
  res.status(200).json({ status: 'success', message: 'Logged out from all devices.' });
});

// ── Get current user ──────────────────────────────────────
export const getMe = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  res.status(200).json({ status: 'success', data: { user } });
});

// ── Update profile (non-password) ────────────────────────
export const updateMe = catchAsync(async (req, res, next) => {

  if (req.body.password) {
    return next(new AppError('Use /auth/update-password to change your password.', 400));
  }

  const allowed = ['name', 'phone', 'location', 'skills', 'experience', 'category', 'resumeLink', 'bio'];
  const filtered = {};
  allowed.forEach((key) => {
    if (req.body[key] !== undefined) filtered[key] = req.body[key];
  });

  const updatedUser = await User.findByIdAndUpdate(req.user.id, filtered, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({ status: 'success', data: { user: updatedUser } });
});

// ── Update password ───────────────────────────────────────
export const updatePassword = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user.id).select('+password');

  if (!(await user.correctPassword(req.body.passwordCurrent, user.password))) {
    return next(new AppError('Your current password is incorrect.', 401));
  }

  user.password = req.body.password;
  await user.save();

  // Password changed → kill all existing sessions, issue a fresh one
  await RefreshToken.deleteMany({ user: user._id });
  await issueTokens(user, 200, req, res);
});

// ── Delete my account (soft delete) ──────────────────────
export const deleteMe = catchAsync(async (req, res, next) => {
  await User.findByIdAndUpdate(req.user.id, { isActive: false });
  await RefreshToken.deleteMany({ user: req.user.id });
  clearRefreshCookie(res);
  res.status(204).json({ status: 'success', data: null });
});


// ── Admin login ───────────────────────────────────────────
export const adminLogin = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.correctPassword(password, user.password))) {
    return next(new AppError('Incorrect email or password.', 401));
  }

  if (user.role !== 'admin') {
    // Same generic message as a bad password — don't reveal that the
    // account exists but lacks admin access. Avoids leaking valid
    // candidate credentials as a signal during admin-panel probing.
    return next(new AppError('Incorrect email or password.', 401));
  }

  await issueTokens(user, 200, req, res);
});

// ── Forgot Password ───────────────────────────────────────────
export const forgotPassword = catchAsync(async (req, res, next) => {
  const { email } = req.body;

  // 1. Find the user by email — silently succeed if not found (prevents enumeration)
  const user = await User.findOne({ email }).select('+passwordResetToken +passwordResetExpires');

  if (!user) {
    // Always respond with 200 to avoid leaking which emails are registered
    return res.status(200).json({
      status: 'success',
      message: 'If an account exists for this email, we have sent password reset instructions.',
    });
  }

  // 2. Generate raw token + store its hash on the user doc
  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  // 3. Build the reset URL the user will click
  const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;

  // 4. Send the email — fire and forget, if it fails, clear the token so the user can try again
  new Email(user, resetUrl).sendPasswordReset().catch(async (err) => {
    console.error('Failed to send password reset email:', err);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false }).catch(e => console.error('Error clearing reset token:', e));
  });

  res.status(200).json({
    status: 'success',
    message: 'If an account exists for this email, we have sent password reset instructions.',
  });
});

// ── Reset Password ────────────────────────────────────────────
export const resetPassword = catchAsync(async (req, res, next) => {
  const { token, password } = req.body;

  // 1. Hash the incoming raw token to compare against the DB
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  // 2. Find user where token matches AND has not expired
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) {
    return next(new AppError('Token is invalid or has expired. Please request a new reset link.', 400));
  }

  // 3. Set the new password and clear the reset token fields
  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  // 4. Kill all existing refresh sessions so other devices are logged out
  await RefreshToken.deleteMany({ user: user._id });

  // 5. Issue new tokens — log the user in immediately
  await issueTokens(user, 200, req, res);
});