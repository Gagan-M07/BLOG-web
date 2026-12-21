/**
 * Authentication and authorization middleware.
 *
 * The JWT only proves *who* the caller is. The user's role is always re-read
 * from the database, so a demoted admin loses access immediately (no stale role
 * claims), and tokens issued before a password change are rejected via
 * tokenVersion.
 */

const User = require('../models/User');
const { verifyToken, readToken } = require('../lib/tokens');
const { getConfig } = require('../config/env');
const { isEmailConfigured } = require('../services/emailService');
const { hasAdminPrivileges } = require('../lib/access');

const resolveUser = async (req) => {
  const { token, source } = readToken(req);
  if (!token) return { error: 'missing' };

  let payload;
  try {
    payload = verifyToken(token);
  } catch (error) {
    return { error: error.name === 'TokenExpiredError' ? 'expired' : 'invalid' };
  }

  const user = await User.findById(payload.sub).select('+tokenVersion name email role avatar emailVerified mfaEnabled');
  if (!user || (user.tokenVersion || 0) !== (payload.tv || 0)) {
    return { error: 'invalid' };
  }
  return { user, source };
};

const attach = (req, user, source) => {
  req.user = {
    id: String(user._id),
    role: user.role,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified !== false,
    mfaEnabled: Boolean(user.mfaEnabled)
  };
  req.userId = String(user._id);
  req.authSource = source;
};

const authMiddleware = async (req, res, next) => {
  try {
    const { user, source, error } = await resolveUser(req);
    if (error) {
      const message = {
        missing: 'Authentication required',
        expired: 'Session expired. Please sign in again.',
        invalid: 'Invalid session. Please sign in again.'
      }[error];
      return res.status(401).json({ success: false, code: `AUTH_${error.toUpperCase()}`, message });
    }
    attach(req, user, source);
    return next();
  } catch (error) {
    return next(error);
  }
};

/** Attaches the user when a valid session exists, but never rejects the request. */
const optionalAuth = async (req, res, next) => {
  try {
    const { user, source } = await resolveUser(req);
    if (user) attach(req, user, source);
  } catch {
    // ignore: anonymous access is allowed
  }
  next();
};

const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Access denied. Admin only.' });
  }
  // Admin sessions only count when the account is protected by an authenticator app.
  if (!hasAdminPrivileges(req.user)) {
    return res.status(403).json({
      success: false,
      code: 'MFA_SETUP_REQUIRED',
      message: 'Turn on two-step sign-in in your account settings to use the admin area.'
    });
  }
  return next();
};

/**
 * Why this user may not publish, comment or upload yet, or null when they may.
 * Accounts created before verification existed have no emailVerified field and count as confirmed.
 * Fails closed: when verification is required but email delivery is not configured,
 * unconfirmed accounts are refused with a clear 503 instead of being let through.
 */
const emailVerificationProblem = (user) => {
  if (!user || user.emailVerified !== false) return null;
  if (!getConfig().requireEmailVerification) return null;
  if (!isEmailConfigured()) {
    return {
      status: 503,
      body: {
        success: false,
        code: 'EMAIL_NOT_CONFIGURED',
        message: 'New accounts can publish, comment and upload once email confirmation is available on this site. Please try again later.'
      }
    };
  }
  return {
    status: 403,
    body: {
      success: false,
      code: 'EMAIL_UNVERIFIED',
      message: 'Confirm your email address first. Check your inbox or send a new link from your profile.'
    }
  };
};

/** Blocks publishing, commenting and uploads until the email address is confirmed. */
const requireVerifiedEmail = (req, res, next) => {
  const problem = emailVerificationProblem(req.user);
  if (problem) return res.status(problem.status).json(problem.body);
  return next();
};

module.exports = { authMiddleware, optionalAuth, adminOnly, requireVerifiedEmail, emailVerificationProblem };
