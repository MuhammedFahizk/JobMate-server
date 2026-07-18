// dotenv MUST be the first import — every other module reads process.env
import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';
import logger from './utils/logger.js';

// ── Connect database ──────────────────────────────────────
connectDB();

// ── Start HTTP server ─────────────────────────────────────
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  logger.info(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

// ── Unhandled promise rejections ──────────────────────────
process.on('unhandledRejection', (err) => {
  logger.error(`Unhandled Rejection: ${err.name} - ${err.message}`);
  logger.error(err.stack);
  server.close(() => {
    logger.error('Server shut down due to unhandled rejection.');
    process.exit(1);
  });
});

// ── Uncaught synchronous exceptions ──────────────────────
process.on('uncaughtException', (err) => {
  logger.error(`Uncaught Exception: ${err.name} - ${err.message}`);
  logger.error(err.stack);
  process.exit(1);
});

// ── Graceful shutdown on SIGTERM ─────────────────────────
process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    logger.info('Process terminated.');
  });
});
