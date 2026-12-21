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
const { signMfaChallenge, verifyMfaChallenge, setMfaCookie, clearMfaCookie, readMfaCookie } = require('../lib/tokens');
const { asyncHandler } = require('../utils/http');
const logger = require('../lib/logger');

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const VERIFY_RESEND_GAP_MS = 2 * 60 * 1000;
const RECOVERY_CODE_COUNT = 8;
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// A real bcrypt hash used to keep login timing similar whether or not the email exists.
const DUMMY_HASH = bcryptjs.hashSync(crypto.randomBytes(16).toString('hex'), 12);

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
  if (isEmailConfigured()) {
    sendEmailVerification(user.email, user.name, verifyToken).catch((error) =>
      logger.error('Verification email failed', { requestId: req.id, errorType: error.name, code: error.code }));
  }
  return startSession(res, user, 201, 'Account created. Check your email to confirm your address.');
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password +tokenVersion');

  // Same response and similar timing for "no such user" and "wrong password".
  const valid = user ? await user.matchPassword(password) : await bcryptjs.compare(String(password), DUMMY_HASH);
  if (!user || !valid) {
    logger.warn('Login failed', { requestId: req.id, ip: req.ip });
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  if (user.mfaEnabled) {
    // Password was right, but no session yet: the second step proves possession of the authenticator.
    setMfaCookie(res, signMfaChallenge(user));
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

/** Second sign-in step: a 6-digit authenticator code or a one-time recovery code. */
exports.verifyMfaLogin = asyncHandler(async (req, res) => {
  const fail = () => res.status(401).json({ success: false, code: 'MFA_INVALID', message: 'That code did not work. Try the current code from your app.' });
  let challenge;
  try {
    challenge = verifyMfaChallenge(readMfaCookie(req));
  } catch {
    clearMfaCookie(res);
    return res.status(401).json({ success: false, code: 'MFA_EXPIRED', message: 'This sign-in attempt expired. Please sign in again.' });
  }

  const user = await User.findById(challenge.sub).select('+tokenVersion +mfaSecret +mfaLastStep +mfaRecoveryCodes');
  if (!user || !user.mfaEnabled || (user.tokenVersion || 0) !== challenge.tv) return fail();

  const { code, recoveryCode } = req.body;
  let consumed;
  if (code) {
    const step = totp.verifyTotp(secretBox.open(user.mfaSecret), code);
    if (step === null) return fail();
    // Atomic check-and-set: each code works once, even with parallel requests.
    consumed = await User.findOneAndUpdate(
      { _id: user._id, $or: [{ mfaLastStep: { $exists: false } }, { mfaLastStep: { $lt: step } }] },
      { $set: { mfaLastStep: step } },
      { returnDocument: 'after' }
    ).select('+tokenVersion');
  } else {
    const hash = hashRecoveryCode(recoveryCode);
    consumed = await User.findOneAndUpdate(
      { _id: user._id, mfaRecoveryCodes: hash },
      { $pull: { mfaRecoveryCodes: hash } },
      { returnDocument: 'after' }
    ).select('+tokenVersion');
    if (consumed) logger.warn('Recovery code used', { userId: String(user._id) });
  }
  if (!consumed) return fail();

  clearMfaCookie(res);
  return startSession(res, consumed, 200, 'Signed in');
});

/** Step 1 of turning on two-step sign-in: re-check the password, then issue a new secret. */
exports.startMfaSetup = asyncHandler(async (req, res) => {
  if (!secretBox.isConfigured()) {
    return res.status(503).json({ success: false, message: 'Two-step sign-in is not available on this server yet.' });
  }
  const user = await User.findById(req.userId).select('+password');
  if (!user || !(await user.matchPassword(req.body.password))) {
    return res.status(400).json({ success: false, message: 'Password is incorrect' });
  }
  if (user.mfaEnabled) return res.status(409).json({ success: false, message: 'Two-step sign-in is already on.' });

  const secret = totp.generateSecret();
  await User.updateOne({ _id: user._id }, { $set: { mfaPendingSecret: secretBox.seal(secret) } });
  return res.json({ success: true, secret, otpauthUrl: totp.otpauthUrl({ secret, account: user.email }) });
});

/** Step 2: confirm a code from the app, switch MFA on, return recovery codes once, sign out other devices. */
exports.enableMfa = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId).select('+mfaPendingSecret');
  if (!user?.mfaPendingSecret) return res.status(400).json({ success: false, message: 'Start the setup again.' });
  const secret = secretBox.open(user.mfaPendingSecret);
  const step = totp.verifyTotp(secret, req.body.code);
  if (step === null) return res.status(400).json({ success: false, message: 'That code did not match. Check the time on your phone and try again.' });

  const codes = newRecoveryCodes();
  const updated = await User.findOneAndUpdate(
    { _id: user._id, mfaPendingSecret: user.mfaPendingSecret },
    {
      $set: { mfaEnabled: true, mfaSecret: user.mfaPendingSecret, mfaLastStep: step, mfaRecoveryCodes: codes.map(hashRecoveryCode) },
      $unset: { mfaPendingSecret: 1 },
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
  const user = await User.findById(req.userId).select('+password +mfaSecret');
  if (!user?.mfaEnabled) return res.status(400).json({ success: false, message: 'Two-step sign-in is not on.' });
  if (user.role === 'admin' && getConfig().requireAdminMfa) {
    return res.status(403).json({ success: false, message: 'Admins must keep two-step sign-in on.' });
  }
  const passwordOk = await user.matchPassword(req.body.password);
  const step = totp.verifyTotp(secretBox.open(user.mfaSecret), req.body.code);
  if (!passwordOk || step === null) return res.status(400).json({ success: false, message: 'Password or code is incorrect' });

  const updated = await User.findByIdAndUpdate(
    user._id,
    { $set: { mfaEnabled: false }, $unset: { mfaSecret: 1, mfaPendingSecret: 1, mfaLastStep: 1, mfaRecoveryCodes: 1 }, $inc: { tokenVersion: 1 } },
    { returnDocument: 'after' }
  ).select('+tokenVersion');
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
  if (!isEmailConfigured()) return res.status(503).json({ success: false, message: 'Email is not available right now.' });
  const user = await User.findById(req.userId).select('+emailVerificationSentAt');
  if (!user || user.emailVerified !== false) return res.status(400).json({ success: false, message: 'Your email is already confirmed.' });
  if (user.emailVerificationSentAt && Date.now() - user.emailVerificationSentAt.getTime() < VERIFY_RESEND_GAP_MS) {
    return res.status(429).json({ success: false, message: 'A link was sent a moment ago. Please wait two minutes before asking again.' });
  }
  const token = crypto.randomBytes(32).toString('hex');
  await User.updateOne(
    { _id: user._id },
    { $set: { emailVerificationTokenHash: hashToken(token), emailVerificationExpires: new Date(Date.now() + VERIFY_TOKEN_TTL_MS), emailVerificationSentAt: new Date() } }
  );
  await sendEmailVerification(user.email, user.name, token);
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
