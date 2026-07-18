import mongoose from 'mongoose';

/**
 * RefreshToken collection — one document per active session.
 *
 * Why separate from User?
 *  - User doc is not written on every token rotation (cleaner)
 *  - Supports multiple device sessions per user in the future
 *  - Easy to query / wipe all sessions for a user with one deleteMany()
 *  - TTL index auto-purges expired tokens — no cron job needed
 *
 * Security properties stored here:
 *  - tokenHash   : SHA-256 of the raw refresh token (never raw token)
 *  - family      : monotonic counter — replay detection across rotations
 *  - expiresAt   : MongoDB TTL auto-deletes this doc when token expires
 */
const refreshTokenSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // SHA-256 hash of the raw refresh token JWT
    // Raw token is never stored — if DB leaks, tokens are useless
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },

    // Monotonically increasing per-session counter.
    // Each rotation bumps this by 1.
    // A replayed old token carries a stale family value →
    // mismatch detected → entire session wiped.
    family: {
      type: Number,
      required: true,
      default: 1,
    },

    // Device/session metadata (optional — useful for "active sessions" UI later)
    userAgent: {
      type: String,
      default: null,
    },
    ip: {
      type: String,
      default: null,
    },

    // When this token expires — MongoDB TTL index removes the doc automatically
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true, // createdAt = when session started
  }
);

// ── Indexes ───────────────────────────────────────────────

// TTL index: MongoDB auto-deletes expired token docs — no manual cleanup
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Fast lookup by user — used in logoutAll() and session listing
refreshTokenSchema.index({ user: 1 });

const RefreshToken = mongoose.model('RefreshToken', refreshTokenSchema);
export default RefreshToken;
