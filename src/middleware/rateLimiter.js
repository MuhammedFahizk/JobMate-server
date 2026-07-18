import rateLimit from 'express-rate-limit';

const createLimiter = (windowMinutes, max, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max,
    message: { status: 'fail', message },
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
  });

export const authLimiter = createLimiter(
  15,
  10,
  'Too many login attempts. Please try again after 15 minutes.'
);

export const apiLimiter = createLimiter(
  15,
  300,
  'Too many requests from this IP. Please try again later.'
);

export const uploadLimiter = createLimiter(
  60,
  20,
  'Too many upload requests. Please wait before trying again.'
);

export const refreshLimiter = createLimiter(
  15,
  30,
  'Too many refresh attempts. Please log in again.'
);
