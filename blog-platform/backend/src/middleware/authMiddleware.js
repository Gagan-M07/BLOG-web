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

const resolveUser = async (req) => {
  const { token, source } = readToken(req);
  if (!token) return { error: 'missing' };

  let payload;
  try {
    payload = verifyToken(token);
  } catch (error) {
    return { error: error.name === 'TokenExpiredError' ? 'expired' : 'invalid' };
  }

  const user = await User.findById(payload.sub).select('+tokenVersion name email role avatar');
  if (!user || (user.tokenVersion || 0) !== (payload.tv || 0)) {
    return { error: 'invalid' };
  }
  return { user, source };
};

const attach = (req, user, source) => {
  req.user = { id: String(user._id), role: user.role, name: user.name, email: user.email };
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
  return next();
};

module.exports = { authMiddleware, optionalAuth, adminOnly };
