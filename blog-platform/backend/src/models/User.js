/**
 * User model: accounts, roles and authentication state.
 */

const mongoose = require('mongoose');
const bcryptjs = require('bcryptjs');
const validator = require('validator');

const BCRYPT_COST = 12;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
      trim: true,
      maxlength: [50, 'Name cannot be more than 50 characters']
    },
    email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      // validator.isEmail is linear-time; the previous hand-written regex was vulnerable to ReDoS.
      validate: { validator: (value) => validator.isEmail(value), message: 'Please add a valid email' }
    },
    password: {
      type: String,
      required: [true, 'Please add a password'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user'
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [500, 'Bio cannot be more than 500 characters'],
      default: ''
    },
    avatar: {
      type: String,
      default: null
    },
    bookmarks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Post'
      }
    ],
    // Incremented on password change/reset; tokens carrying an older version are rejected.
    tokenVersion: {
      type: Number,
      default: 0,
      select: false
    },
    passwordResetTokenHash: {
      type: String,
      select: false
    },
    passwordResetExpires: {
      type: Date,
      select: false
    },
    // false = must confirm the address. Missing (accounts created before verification existed) counts as verified.
    emailVerified: { type: Boolean },
    emailVerificationTokenHash: { type: String, select: false },
    emailVerificationExpires: { type: Date, select: false },
    emailVerificationSentAt: { type: Date, select: false },
    // Two-step sign-in with an authenticator app (TOTP). Secrets are encrypted at rest.
    mfaEnabled: { type: Boolean, default: false },
    mfaSecret: { type: String, select: false },
    mfaPendingSecret: { type: String, select: false },
    mfaLastStep: { type: Number, select: false },
    mfaRecoveryCodes: { type: [String], select: false, default: undefined },
    // Setup transaction: the pending secret is only valid briefly and for the session version it was created in.
    mfaPendingExpires: { type: Date, select: false },
    mfaPendingVersion: { type: Number, select: false },
    mfaPendingAttempts: { type: Number, select: false },
    // Sign-in challenge: one active challenge per account (sha256 of its jti), with its own attempt counter.
    mfaChallengeHash: { type: String, select: false },
    mfaChallengeExpires: { type: Date, select: false },
    mfaChallengeAttempts: { type: Number, select: false },
    // Per-account failures across all challenges; a new password step does not reset them.
    mfaFailedAttempts: { type: Number, select: false },
    mfaLockedUntil: { type: Date, select: false }
  },
  {
    timestamps: true
  }
);

userSchema.statics.hashPassword = async function hashPassword(password) {
  if (typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Password exceeds bcrypt input limit');
  }
  return bcryptjs.hash(password, BCRYPT_COST);
};

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await this.constructor.hashPassword(this.password);
});

userSchema.methods.matchPassword = function matchPassword(enteredPassword) {
  return bcryptjs.compare(String(enteredPassword || ''), this.password);
};

/** The only shape of a user that is ever sent to the account owner. */
userSchema.methods.toPrivateJSON = function toPrivateJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    bio: this.bio || '',
    avatar: this.avatar || null,
    emailVerified: this.emailVerified !== false,
    mfaEnabled: Boolean(this.mfaEnabled),
    createdAt: this.createdAt
  };
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.tokenVersion;
    delete ret.passwordResetTokenHash;
    delete ret.passwordResetExpires;
    delete ret.emailVerificationTokenHash;
    delete ret.emailVerificationExpires;
    delete ret.emailVerificationSentAt;
    delete ret.mfaSecret;
    delete ret.mfaPendingSecret;
    delete ret.mfaLastStep;
    delete ret.mfaRecoveryCodes;
    for (const key of ['mfaPendingExpires', 'mfaPendingVersion', 'mfaPendingAttempts', 'mfaChallengeHash',
      'mfaChallengeExpires', 'mfaChallengeAttempts', 'mfaFailedAttempts', 'mfaLockedUntil']) delete ret[key];
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('User', userSchema);
