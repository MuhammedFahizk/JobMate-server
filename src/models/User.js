import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const userSchema = new mongoose.Schema(
  {
    // ── Identity ──────────────────────────────────────────
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    phone: {
      type: String,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    passwordChangedAt: Date,
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },

    // NOTE: refresh token storage moved to the separate RefreshToken
    // collection (src/models/RefreshToken.js). See that file for why.

    // ── Role & Status ─────────────────────────────────────
    role: {
      type: String,
      enum: ['candidate', 'admin'],
      default: 'candidate',
    },
    isActive: {
      type: Boolean,
      default: true,
      select: false,
    },

    // ── Profile ───────────────────────────────────────────
    avatarUrl: {
      type: String,
      default: null,
    },
    avatarPublicId: {
      type: String,
      default: null,
      select: false,
    },

    // ── Candidate-specific ────────────────────────────────
    isVerified: {
      type: Boolean,
      default: false,
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid'],
      default: 'unpaid',
    },
    location: {
      type: String,
      trim: true,
      maxlength: [100, 'Location cannot exceed 100 characters'],
    },
    skills: {
      type: [String],
      default: [],
    },
    experience: {
      type: String,
      // enum: ['fresher', '0-1', '1-3', '3-5', '5+'],
      default: 'fresher',
    },
    category: {
      type: String,
      trim: true,
    },
    resumeLink: {
      type: String,
      trim: true,
    },
    bio: {
      type: String,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Indexes ───────────────────────────────────────────────
// email index is implicit from unique:true on the field — no need to re-declare.
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ createdAt: -1 });


// ── Virtual: initials (for avatar fallback) ───────────────
userSchema.virtual('initials').get(function () {
  return this.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
});

// ── Pre-save: hash password ───────────────────────────────
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// ── Pre-save: set passwordChangedAt ──────────────────────
userSchema.pre('save', function (next) {
  if (!this.isModified('password') || this.isNew) return next();
  this.passwordChangedAt = Date.now() - 1000;
  next();
});

// ── Query middleware: exclude inactive users ──────────────
userSchema.pre(/^find/, function (next) {
  if (this.getOptions().withInactive) {
    return next();
  }
  this.find({ isActive: { $ne: false } });
  next();
});

// ── Instance method: verify password ─────────────────────
userSchema.methods.correctPassword = async function (candidatePassword, userPassword) {
  return await bcrypt.compare(candidatePassword, userPassword);
};

// ── Instance method: check if password changed after JWT ──
userSchema.methods.changedPasswordAfter = function (JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

// ── Instance method: create password reset token ──────────
userSchema.methods.createPasswordResetToken = function () {
  // 1. Generate a cryptographically secure random token (raw)
  const resetToken = crypto.randomBytes(32).toString('hex');

  // 2. Hash it — only the hash is stored in the DB
  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  // 3. Set 10-minute expiry
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000;

  // 4. Return the raw token (to be sent in the email URL)
  return resetToken;
};

const User = mongoose.model('User', userSchema);
export default User;
