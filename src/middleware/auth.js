import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import { verifyAccessToken } from '../utils/tokenUtils.js';

/**
 * protect — verifies the SHORT-LIVED access token only.
 * Token comes from Authorization: Bearer <accessToken> header.
 * Refresh token (cookie) is never accepted here.
 */
export const protect = catchAsync(async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new AppError('Access token missing. Please log in.', 401));
  }

  let decoded;
  try {
    decoded = await verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      const error = new AppError('Access token expired.', 401);
      error.code = 'TOKEN_EXPIRED';
      return next(error);
    }
    return next(new AppError('Invalid access token. Please log in again.', 401));
  }

  if (decoded.type !== 'access') {
    return next(new AppError('Invalid token type.', 401));
  }

  const currentUser = await User.findById(decoded.id).select('+isActive');
  if (!currentUser) {
    return next(new AppError('Account no longer exists.', 401));
  }

  if (currentUser.changedPasswordAfter(decoded.iat)) {
    return next(new AppError('Password recently changed. Please log in again.', 401));
  }

  req.user = currentUser;
  next();
});

/**
 * restrictTo — role-based access control. Always used after protect.
 */
export const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }
    next();
  };
};

/**
 * optionalAuth — checks for a token and sets req.user if valid,
 * but proceeds without error if missing or invalid.
 */
export const optionalAuth = catchAsync(async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) return next();

  let decoded;
  try {
    decoded = await verifyAccessToken(token);
  } catch (err) {
    return next();
  }

  if (decoded.type !== 'access') return next();

  const currentUser = await User.findById(decoded.id).select('+isActive');
  if (!currentUser || !currentUser.isActive) return next();

  if (currentUser.changedPasswordAfter(decoded.iat)) return next();

  req.user = currentUser;
  next();
});
