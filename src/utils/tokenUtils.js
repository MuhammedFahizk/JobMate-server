import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { promisify } from 'util';

const verifyJwt = promisify(jwt.verify);

export const signAccessToken = (id, role) =>
  jwt.sign({ id, role, type: 'access' }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '1m',
  });

export const signRefreshToken = (id, family) =>
  jwt.sign({ id, family, type: 'refresh' }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  });

export const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

export const verifyAccessToken = async (token) =>
  verifyJwt(token, process.env.JWT_ACCESS_SECRET);

export const verifyRefreshToken = async (token) =>
  verifyJwt(token, process.env.JWT_REFRESH_SECRET);

export const getRefreshExpiryDate = () => {
  const days = parseInt(process.env.JWT_REFRESH_COOKIE_DAYS) || 7;
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
};

export const setRefreshCookie = (res, token, req) => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: req.secure || req.headers['x-forwarded-proto'] === 'https',
    sameSite: 'strict',
    expires: getRefreshExpiryDate(),
    path: '/api/v1/auth',
  });
};

export const clearRefreshCookie = (res) => {
  res.cookie('refreshToken', '', {
    httpOnly: true,
    expires: new Date(0),
    path: '/api/v1/auth',
  });
};
