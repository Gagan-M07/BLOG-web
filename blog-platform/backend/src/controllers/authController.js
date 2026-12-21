/**
 * Authentication controller: registration, login, logout, profile and passwords.
 */

const crypto = require('crypto');
const bcryptjs = require('bcryptjs');
const User = require('../models/User');
const Post = require('../models/Post');
const { signToken, setSessionCookie, clearSessionCookie, readToken, verifyToken } = require('../lib/tokens');
const { uploadImage } = require('../services/uploadService');
const { sendPasswordReset, sendEmailVerification, isEmailConfigured } = require('../services/emailService');
const { getConfig } = require('../config/env');
const totp = require('../lib/totp');
const secretBox = require('../lib/secretBox');
const { signMfaChallenge, verifyMfaChallenge, setMfaCookie, clearMfaCookie, readMfaCookie, MFA_TTL_SECONDS } = require('../lib/tokens');
const { asyncHandler } = require('../utils/http');
const logger = require('../lib/logger');

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const VERIFY_RESEND_GAP_MS = 2 * 60 * 1000;
const RECOVERY_CODE_COUNT = 8;
const MFA_SETUP_TTL_MS = 10 * 60 * 1000;
const MFA_SETUP_MAX_ATTEMPTS = 5;
const MFA_CHALLENGE_MAX_ATTEMPTS = 5; // wrong codes per sign-in challenge
const MFA_ACCOUNT_MAX_FAILURES = 10; // wrong codes per account, across challenges, before a lock
const MFA_LOCK_MS = 15 * 60 * 1000;
const CHALLENGE_FIELDS = { mfaChallengeHash: 1, mfaChallengeExpires: 1, mfaChallengeAttempts: 1 };
const PENDING_FIELDS = { mfaPendingSecret: 1, mfaPendingExpires: 1, mfaPendingVersion: 1, mfaPendingAttempts: 1 };
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// A real bcrypt hash used to keep login timing similar whether or not the email exists.
const DUMMY_HASH = bcryptjs.hashSync(crypto.randomBytes(16).toString('hex'), 12);

// Matches the session generation a token or challenge was issued for (legacy accounts have no field = 0).
const versionMatch = (tv) => (tv === 0
  ? { $or: [{ tokenVersion: 0 }, { tokenVersion: { $exists: false } }] }
  : { tokenVersion: tv });
const notLocked = (now) => ({ $or: [{ mfaLockedUntil: { $exists: false } }, { mfaLockedUntil: null }, { mfaLockedUntil: { $lte: now } }] });

/** Counts a wrong second-step code against the account; locks it once the limit is reached. */
const recordMfaFailure = async (userId, failuresSoFar) => {
  let failures = failuresSoFar;
  if (failures === undefined) {
    const counted = await User.findByIdAndUpdate(userId, { $inc: { mfaFailedAttempts: 1 } }, { returnDocument: 'after' }).select('+mfaFailedAttempts');
    failures = counted?.mfaFailedAttempts || 0;
  }
  if (failures < MFA_ACCOUNT_MAX_FAILURES) return false;
  await User.updateOne(
    { _id: userId },
    { $set: { mfaLockedUntil: new Date(Date.now() + MFA_LOCK_MS), mfaFailedAttempts: 0 }, $unset: CHALLENGE_FIELDS }
  );
  logger.warn('Two-step sign-in locked after repeated wrong codes', { userId: String(userId) });
  return true;
};
const lockedResponse = (res) => res.status(429).json({
  success: false,
  code: 'MFA_LOCKED',
  message: 'Too many wrong codes. Two-step sign-in is paused for 15 minutes for this account.'
});

/** Sends the confirmation email and reports what actually happened ('sent', 'failed' or 'not_configured'). */
const deliverVerification = async (req, user, token) => {
  if (!isEmailConfigured()) return 'not_configured';
  try {
    const result = await sendEmailVerification(user.email, user.name, token);
    if (result?.success) return 'sent';
  } catch (error) {
    logger.error('Verification email failed', { requestId: req.id, errorType: error.name, code: error.code });
    return 'failed';
  }
  logger.error('Verification email failed', { requestId: req.id, userId: String(user._id) });
  return 'failed';
};

const startSession = (res, user, statusCode, message) => {
  const token = signToken(user);
  setSessionCookie(res, token);
  return res.status(statusCode).json({
    success: true,
    message,
    user: user.toPrivateJSON()
  });
};

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const exists = await User.exists({ email });
  if (exists) {
    return res.status(409).json({ success: false, message: 'An account with this email already exists. Try signing in.' });
  }

  // Role is never taken from the request body: every new account is a regular user.
  const verifyToken = crypto.randomBytes(32).toString('hex');
  const user = await User.create({
    name,
    email,
    password,
    role: 'user',
    emailVerified: false,
    emailVerificationTokenHash: hashToken(verifyToken),
    emailVerificationExpires: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
    emailVerificationSentAt: new Date()
  });
  logger.info('User registered', { userId: String(user._id) });
  const delivery = await deliverVerification(req, user, verifyToken);
  const message = {
    sent: 'Account created. Check your email to confirm your address.',
    failed: 'Account created, but we could not send the confirmation email. Send a new link from your profile.',
    not_configured: 'Account created. Email confirmation is not available on this server yet.'
  }[delivery];
  setSessionCookie(res, signToken(user));
  return res.status(201).json({ success: true, message, verificationEmail: delivery, user: user.toPrivateJSON() });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password +tokenVersion');

  // Same response and similar timing for "no such user" and "wrong password".
  const valid = user ? await user.matchPassword(password) : await bcryptjs.compare(String(password), DUMMY_HASH);
  if (!user || !valid) {
    logger.warn('Login failed', { requestId: req.id, ip: req.clientIp });
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  if (user.mfaEnabled) {
    // Password was right, but no session yet: the second step proves possession of the authenticator.
    // A new challenge replaces any earlier one. The per-account failure counter and lock are kept,
    // so repeating the password step does not earn more guesses.
    const jti = crypto.randomBytes(16).toString('hex');
    const tv = user.tokenVersion || 0;
    const issued = await User.updateOne(
      { $and: [{ _id: user._id, mfaEnabled: true }, versionMatch(tv)] },
      { $set: { mfaChallengeHash: hashToken(jti), mfaChallengeExpires: new Date(Date.now() + MFA_TTL_SECONDS * 1000), mfaChallengeAttempts: 0 } }
    );
    if (!issued.matchedCount) return res.status(409).json({ success: false, message: 'Your account changed during sign-in. Please try again.' });
    setMfaCookie(res, signMfaChallenge(user, jti));
    return res.json({ success: true, mfaRequired: true, message: 'Enter the code from your authenticator app.' });
  }

  return startSession(res, user, 200, 'Signed in');
});

const hashRecoveryCode = (code) => hashToken(String(code).toLowerCase().replace(/[^a-z0-9]/g, ''));
const newRecoveryCodes = () =>
  Array.from({ length: RECOVERY_CODE_COUNT }, () => {
    const raw = crypto.randomBytes(5).toString('hex');
    return `${raw.slice(0, 5)}-${raw.slice(5)}`;
  });

/**
 * Second sign-in step: a 6-digit authenticator code or a one-time recovery code.
 *
 * The challenge cookie only names a server-side challenge (by jti). Every attempt is first
 * reserved atomically against that challenge, so parallel requests cannot exceed the
 * per-challenge or per-account limits. A session is only created by the single update that
 * still finds the same challenge, session version (tokenVersion) and enabled MFA, and that
 * update deletes the challenge: a code works once, and a password reset, sign-out everywhere,
 * role change or MFA reset in the meantime makes the challenge useless.
 */
exports.verifyMfaLogin = asyncHandler(async (req, res) => {
  const fail = () => res.status(401).json({ success: false, code: 'MFA_INVALID', message: 'That code did not work. Try the current code from your app.' });
  const expired = () => {
    clearMfaCookie(res);
    return res.status(401).json({ success: false, code: 'MFA_EXPIRED', message: 'This sign-in attempt expired. Please sign in again.' });
  };
  let challenge;
  try {
    challenge = verifyMfaChallenge(readMfaCookie(req));
  } catch {
    return expired();
  }

  const now = new Date();
  const challengeHash = hashToken(challenge.jti);
  const current = { _id: challenge.sub, mfaEnabled: true, mfaChallengeHash: challengeHash };
  const reserved = await User.findOneAndUpdate(
    { $and: [{ ...current, mfaChallengeExpires: { $gt: now }, mfaChallengeAttempts: { $lt: MFA_CHALLENGE_MAX_ATTEMPTS } }, versionMatch(challenge.tv), notLocked(now)] },
    { $inc: { mfaChallengeAttempts: 1, mfaFailedAttempts: 1 } },
    { returnDocument: 'after' }
  ).select('+mfaSecret +mfaFailedAttempts');
  if (!reserved) {
    if (await User.exists({ _id: challenge.sub, mfaLockedUntil: { $gt: now } })) {
      clearMfaCookie(res);
      return lockedResponse(res);
    }
    return expired();
  }

  const { code, recoveryCode } = req.body;
  const done = { $unset: { ...CHALLENGE_FIELDS, mfaLockedUntil: 1 }, $set: { mfaFailedAttempts: 0 } };
  const owner = [current, versionMatch(challenge.tv)];
  let consumed = null;
  if (code) {
    const step = totp.verifyTotp(secretBox.open(reserved.mfaSecret), code);
    if (step !== null) {
      consumed = await User.findOneAndUpdate(
        { $and: [...owner, { $or: [{ mfaLastStep: { $exists: false } }, { mfaLastStep: { $lt: step } }] }] },
        { ...done, $set: { ...done.$set, mfaLastStep: step } },
        { returnDocument: 'after' }
      ).select('+tokenVersion');
    }
  } else {
    const hash = hashRecoveryCode(recoveryCode);
    consumed = await User.findOneAndUpdate(
      { $and: [...owner, { mfaRecoveryCodes: hash }] },
      { ...done, $pull: { mfaRecoveryCodes: hash } },
      { returnDocument: 'after' }
    ).select('+tokenVersion');
    if (consumed) logger.warn('Recovery code used', { userId: String(consumed._id), requestId: req.id });
  }

  if (!consumed) {
    logger.warn('Two-step code rejected', { userId: String(reserved._id), requestId: req.id, method: code ? 'app' : 'recovery' });
    if (await recordMfaFailure(reserved._id, reserved.mfaFailedAttempts)) {
      clearMfaCookie(res);
      return lockedResponse(res);
    }
    return fail();
  }

  clearMfaCookie(res);
  return startSession(res, consumed, 200, 'Signed in');
});

/** Step 1 of turning on two-step sign-in: re-check the password, then issue a new secret. */
exports.startMfaSetup = asyncHandler(async (req, res) => {
  if (!secretBox.isConfigured()) {
    return res.status(503).json({ success: false, message: 'Two-step sign-in is not available on this server yet.' });
  }
  const user = await User.findById(req.userId).select('+password +tokenVersion');
  if (!user || !(await user.matchPassword(req.body.password))) {
    return res.status(400).json({ success: false, message: 'Password is incorrect' });
  }
  if (user.mfaEnabled) return res.status(409).json({ success: false, message: 'Two-step sign-in is already on.' });

  // A setup transaction: replaces any older pending secret, expires in 10 minutes and is tied to the
  // current session version, so a password change or sign-out everywhere voids it.
  const secret = totp.generateSecret();
  const tv = user.tokenVersion || 0;
  const started = await User.updateOne(
    { $and: [{ _id: user._id, mfaEnabled: { $ne: true } }, versionMatch(tv)] },
    { $set: { mfaPendingSecret: secretBox.seal(secret), mfaPendingExpires: new Date(Date.now() + MFA_SETUP_TTL_MS), mfaPendingVersion: tv, mfaPendingAttempts: 0 } }
  );
  if (!started.matchedCount) return res.status(409).json({ success: false, message: 'Your account changed. Reload the page and try again.' });
  return res.json({ success: true, secret, otpauthUrl: totp.otpauthUrl({ secret, account: user.email }) });
});

/** Step 2: confirm a code from the app, switch MFA on, return recovery codes once, sign out other devices. */
exports.enableMfa = asyncHandler(async (req, res) => {
  const restart = () => res.status(400).json({ success: false, code: 'MFA_SETUP_EXPIRED', message: 'Start the setup again.' });
  const user = await User.findById(req.userId).select('+mfaPendingSecret +mfaPendingExpires +mfaPendingVersion +tokenVersion');
  const tv = user?.tokenVersion || 0;
  if (!user?.mfaPendingSecret || !(user.mfaPendingExpires > new Date()) || user.mfaPendingVersion !== tv) return restart();
  if (user.mfaEnabled) return res.status(409).json({ success: false, message: 'Two-step sign-in is already on.' });

  // Reserve an attempt first so parallel guesses cannot exceed the limit.
  const pending = { _id: user._id, mfaPendingSecret: user.mfaPendingSecret, mfaEnabled: { $ne: true } };
  const counted = await User.updateOne(
    { ...pending, mfaPendingAttempts: { $lt: MFA_SETUP_MAX_ATTEMPTS } },
    { $inc: { mfaPendingAttempts: 1 } }
  );
  if (!counted.modifiedCount) {
    await User.updateOne(pending, { $unset: PENDING_FIELDS });
    return restart();
  }
  const secret = secretBox.open(user.mfaPendingSecret);
  const step = totp.verifyTotp(secret, req.body.code);
  if (step === null) return res.status(400).json({ success: false, message: 'That code did not match. Check the time on your phone and try again.' });

  const codes = newRecoveryCodes();
  const updated = await User.findOneAndUpdate(
    { $and: [{ ...pending, mfaPendingExpires: { $gt: new Date() } }, versionMatch(tv)] },
    {
      $set: { mfaEnabled: true, mfaSecret: user.mfaPendingSecret, mfaLastStep: step, mfaRecoveryCodes: codes.map(hashRecoveryCode), mfaFailedAttempts: 0 },
      $unset: { ...PENDING_FIELDS, ...CHALLENGE_FIELDS, mfaLockedUntil: 1 },
      $inc: { tokenVersion: 1 }
    },
    { returnDocument: 'after' }
  ).select('+tokenVersion');
  if (!updated) return res.status(409).json({ success: false, message: 'Setup changed in another window. Start again.' });

  logger.info('MFA enabled', { userId: String(user._id) });
  setSessionCookie(res, signToken(updated));
  return res.json({ success: true, message: 'Two-step sign-in is on. Other devices were signed out.', recoveryCodes: codes, user: updated.toPrivateJSON() });
});

/** Turning it off needs the password and a current code. Admins cannot turn it off while it is required. */
exports.disableMfa = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId).select('+password +mfaSecret +tokenVersion +mfaLockedUntil');
  if (!user?.mfaEnabled) return res.status(400).json({ success: false, message: 'Two-step sign-in is not on.' });
  if (user.role === 'admin' && getConfig().requireAdminMfa) {
    return res.status(403).json({ success: false, message: 'Admins must keep two-step sign-in on.' });
  }
  if (user.mfaLockedUntil > new Date()) return lockedResponse(res);
  const passwordOk = await user.matchPassword(req.body.password);
  const step = totp.verifyTotp(secretBox.open(user.mfaSecret), req.body.code);
  if (!passwordOk || step === null) {
    if (passwordOk && await recordMfaFailure(user._id)) return lockedResponse(res);
    return res.status(400).json({ success: false, message: 'Password or code is incorrect' });
  }

  // Same secret, same session version, and the code has not been used before.
  const updated = await User.findOneAndUpdate(
    { $and: [
      { _id: user._id, mfaEnabled: true, mfaSecret: user.mfaSecret },
      versionMatch(user.tokenVersion || 0),
      { $or: [{ mfaLastStep: { $exists: false } }, { mfaLastStep: { $lt: step } }] }
    ] },
    {
      $set: { mfaEnabled: false },
      $unset: { mfaSecret: 1, mfaLastStep: 1, mfaRecoveryCodes: 1, mfaFailedAttempts: 1, mfaLockedUntil: 1, ...PENDING_FIELDS, ...CHALLENGE_FIELDS },
      $inc: { tokenVersion: 1 }
    },
    { returnDocument: 'after' }
  ).select('+tokenVersion');
  if (!updated) return res.status(409).json({ success: false, message: 'That code was already used or your account changed. Try again with a new code.' });
  setSessionCookie(res, signToken(updated));
  return res.json({ success: true, message: 'Two-step sign-in is off.', user: updated.toPrivateJSON() });
});

/** Confirms an email address from the emailed link. Works on any device, signed in or not. */
exports.verifyEmail = asyncHandler(async (req, res) => {
  const user = await User.findOneAndUpdate(
    { emailVerificationTokenHash: hashToken(req.body.token), emailVerificationExpires: { $gt: new Date() } },
    { $set: { emailVerified: true }, $unset: { emailVerificationTokenHash: 1, emailVerificationExpires: 1, emailVerificationSentAt: 1 } },
    { returnDocument: 'after' }
  );
  if (!user) return res.status(400).json({ success: false, message: 'This confirmation link is invalid or has expired. Send a new one from your profile.' });
  return res.json({ success: true, message: 'Email confirmed. Thank you.' });
});

exports.resendVerification = asyncHandler(async (req, res) => {
  if (!isEmailConfigured()) return res.status(503).json({ success: false, code: 'EMAIL_NOT_CONFIGURED', message: 'Email is not available right now.' });
  const now = Date.now();
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  // Atomic cooldown: of several parallel requests only one can claim the slot, so only one link exists.
  const user = await User.findOneAndUpdate(
    {
      _id: req.userId,
      emailVerified: false,
      $or: [{ emailVerificationSentAt: { $exists: false } }, { emailVerificationSentAt: null }, { emailVerificationSentAt: { $lte: new Date(now - VERIFY_RESEND_GAP_MS) } }]
    },
    { $set: { emailVerificationTokenHash: tokenHash, emailVerificationExpires: new Date(now + VERIFY_TOKEN_TTL_MS), emailVerificationSentAt: new Date(now) } },
    { returnDocument: 'after' }
  );
  if (!user) {
    const verified = await User.exists({ _id: req.userId, emailVerified: { $ne: false } });
    if (verified) return res.status(400).json({ success: false, message: 'Your email is already confirmed.' });
    return res.status(429).json({ success: false, message: 'A link was sent a moment ago. Please wait two minutes before asking again.' });
  }

  const delivery = await deliverVerification(req, user, token);
  if (delivery !== 'sent') {
    // Give the cooldown back so the person can retry soon; only if no newer link was issued meanwhile.
    await User.updateOne({ _id: user._id, emailVerificationTokenHash: tokenHash }, { $unset: { emailVerificationSentAt: 1 } });
    return res.status(502).json({ success: false, code: 'EMAIL_DELIVERY_FAILED', message: 'We could not send the email right now. Please try again in a few minutes.' });
  }
  return res.json({ success: true, message: 'A new confirmation link is on its way.' });
});

// Invalidate every session at the current version, not merely the browser cookie.
exports.logout = asyncHandler(async (req, res) => {
  const { token } = readToken(req);
  let payload;
  try { if (token) payload = verifyToken(token); } catch { /* already expired or invalid */ }
  if (payload && /^[a-f0-9]{24}$/i.test(payload.sub) && Number.isSafeInteger(payload.tv)) {
    const version = payload.tv === 0
      ? { $or: [{ tokenVersion: 0 }, { tokenVersion: { $exists: false } }] }
      : { tokenVersion: payload.tv };
    await User.updateOne({ _id: payload.sub, ...version }, { $inc: { tokenVersion: 1 } });
  }
  clearSessionCookie(res);
  res.json({ success: true, message: 'Signed out on all devices' });
});

exports.getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId).populate({
    path: 'bookmarks',
    match: { isDraft: false },
    select: 'slug title excerpt coverImage coverImageAlt author category readingTime destination travelType createdAt publishedAt'
  });
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  return res.json({
    success: true,
    user: { ...user.toPrivateJSON(), bookmarks: (user.bookmarks || []).filter(Boolean) }
  });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, bio, avatar, avatarData } = req.body;
  const updates = {};

  if (typeof name === 'string') updates.name = name;
  if (typeof bio === 'string') updates.bio = bio;
  if (typeof avatar === 'string') updates.avatar = avatar || null;

  if (avatarData) {
    const upload = await uploadImage(avatarData, { folder: 'wander-world/avatars', maxBytes: 2 * 1024 * 1024 });
    if (!upload.success) {
      return res.status(upload.status || 400).json({ success: false, message: upload.message });
    }
    updates.avatar = upload.url;
  }

  // Only the fields above can change: role, email, password and bookmarks are not mass-assignable here.
  const user = await User.findByIdAndUpdate(req.userId, updates, { returnDocument: 'after', runValidators: true });
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  return res.json({ success: true, message: 'Profile updated', user: user.toPrivateJSON() });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.userId).select('+password +tokenVersion');
  if (!user || !(await user.matchPassword(currentPassword))) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect' });
  }
  const password = await User.hashPassword(newPassword);
  // Compare the original hash to prevent a simultaneous reset/change from being overwritten.
  const updated = await User.findOneAndUpdate(
    { _id: user._id, password: user.password },
    { $set: { password }, $unset: { passwordResetTokenHash: 1, passwordResetExpires: 1 }, $inc: { tokenVersion: 1 } },
    { returnDocument: 'after' }
  ).select('+tokenVersion');
  if (!updated) return res.status(409).json({ success: false, message: 'Password changed concurrently. Please sign in again.' });
  return startSession(res, updated, 200, 'Password updated');
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const generic = {
    success: true,
    message: 'If an account exists for that email, a reset link has been sent.'
  };

  if (!isEmailConfigured()) {
    return res.status(503).json({ success: false, message: 'Password reset by email is not available right now.' });
  }

  // Respond before the account lookup and delivery, keeping the HTTP response independent
  // of whether the address exists. A durable background queue is recommended at scale.
  res.json(generic);
  try {
    const user = await User.findOne({ email: req.body.email });
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      user.passwordResetTokenHash = hashToken(token);
      user.passwordResetExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
      await user.save({ validateBeforeSave: false });
      await sendPasswordReset(user.email, user.name, token);
    }
  } catch (error) {
    logger.error('Password reset delivery failed', { requestId: req.id, errorType: error.name, code: error.code });
  }
});

exports.resetPassword = asyncHandler(async (req, res) => {
  // Match and consume in one atomic database operation. Only one concurrent request wins.
  const password = await User.hashPassword(req.body.password);
  const user = await User.findOneAndUpdate(
    { passwordResetTokenHash: hashToken(req.params.token || req.body.token), passwordResetExpires: { $gt: new Date() } },
    { $set: { password }, $unset: { passwordResetTokenHash: 1, passwordResetExpires: 1 }, $inc: { tokenVersion: 1 } },
    { returnDocument: 'after' }
  );

  if (!user) {
    return res.status(400).json({ success: false, message: 'This reset link is invalid or has expired.' });
  }

  clearSessionCookie(res);
  return res.json({ success: true, message: 'Password reset. Please sign in with your new password.' });
});

/** Public author profile: no email or other private fields. */
exports.getPublicProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId).select('name bio avatar createdAt');
  if (!user) return res.status(404).json({ success: false, message: 'Author not found' });

  const postCount = await Post.countDocuments({ author: user._id, isDraft: false });
  return res.json({
    success: true,
    author: { id: user._id, name: user.name, bio: user.bio || '', avatar: user.avatar || null, createdAt: user.createdAt, postCount }
  });
});
