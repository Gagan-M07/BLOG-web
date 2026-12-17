/**
 * Authentication controller: registration, login, logout, profile and passwords.
 */

const crypto = require('crypto');
const bcryptjs = require('bcryptjs');
const User = require('../models/User');
const Post = require('../models/Post');
const { signToken, setSessionCookie, clearSessionCookie } = require('../lib/tokens');
const { uploadImage } = require('../services/uploadService');
const { sendPasswordReset, isEmailConfigured } = require('../services/emailService');
const { asyncHandler } = require('../utils/http');
const logger = require('../lib/logger');

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// A real bcrypt hash used to keep login timing similar whether or not the email exists.
const DUMMY_HASH = bcryptjs.hashSync(crypto.randomBytes(16).toString('hex'), 12);

const startSession = (res, user, statusCode, message) => {
  const token = signToken(user);
  setSessionCookie(res, token);
  return res.status(statusCode).json({
    success: true,
    message,
    // The token is also returned for non-browser API clients. The web app ignores it
    // and relies on the HttpOnly cookie instead.
    token,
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
  const user = await User.create({ name, email, password, role: 'user' });
  logger.info('User registered', { userId: String(user._id) });
  return startSession(res, user, 201, 'Account created');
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

  return startSession(res, user, 200, 'Signed in');
});

exports.logout = (req, res) => {
  clearSessionCookie(res);
  res.json({ success: true, message: 'Signed out' });
};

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
  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1; // signs out every other session
  await user.save();
  return startSession(res, user, 200, 'Password updated');
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const generic = {
    success: true,
    message: 'If an account exists for that email, a reset link has been sent.'
  };

  if (!isEmailConfigured()) {
    return res.status(503).json({ success: false, message: 'Password reset by email is not available right now.' });
  }

  const user = await User.findOne({ email: req.body.email });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.passwordResetTokenHash = hashToken(token);
    user.passwordResetExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await user.save({ validateBeforeSave: false });
    await sendPasswordReset(user.email, user.name, token);
  }
  // Identical response whether or not the account exists (prevents account enumeration).
  return res.json(generic);
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    passwordResetTokenHash: hashToken(req.params.token),
    passwordResetExpires: { $gt: new Date() }
  }).select('+passwordResetTokenHash +passwordResetExpires +tokenVersion');

  if (!user) {
    return res.status(400).json({ success: false, message: 'This reset link is invalid or has expired.' });
  }

  user.password = req.body.password;
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  return startSession(res, user, 200, 'Password reset. You are now signed in.');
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
