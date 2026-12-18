/**
 * JWT issuing/verification and the session cookie.
 *
 * Browsers receive the JWT in an HttpOnly cookie, so JavaScript (and therefore
 * an XSS payload) cannot read it. Non-browser clients (tests, scripts) may send
 * the same JWT as "Authorization: Bearer <token>".
 */

const jwt = require('jsonwebtoken');
const { getConfig } = require('../config/env');

const COOKIE_NAME = 'ww_session';
const JWT_ALGORITHM = 'HS256';
const JWT_ISSUER = 'wander-world-api';
const JWT_AUDIENCE = 'wander-world-web';

const parseDurationMs = (value) => {
  const match = /^(\d+)\s*([smhd])?$/.exec(String(value).trim());
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const amount = Number(match[1]);
  const unit = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[match[2] || 's'];
  return amount * unit;
};

const signToken = (user) => {
  const { jwtSecret, jwtExpire } = getConfig();
  return jwt.sign(
    { sub: String(user._id), tv: user.tokenVersion || 0 },
    jwtSecret,
    { algorithm: JWT_ALGORITHM, expiresIn: parseDurationMs(jwtExpire) / 1000, issuer: JWT_ISSUER, audience: JWT_AUDIENCE }
  );
};

const verifyToken = (token) => {
  const { jwtSecret } = getConfig();
  // Explicit algorithm allowlist prevents "alg: none" and algorithm-confusion attacks.
  const payload = jwt.verify(token, jwtSecret, {
    algorithms: [JWT_ALGORITHM],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE
  });
  if (typeof payload.sub !== 'string' || !/^[a-f0-9]{24}$/i.test(payload.sub) || !Number.isSafeInteger(payload.tv) || payload.tv < 0) {
    throw new Error('Invalid token claims');
  }
  return payload;
};

const cookieOptions = () => {
  const config = getConfig();
  const sameSite = config.cookieSameSite;
  return {
    httpOnly: true,
    secure: config.isProduction || sameSite === 'none',
    sameSite,
    path: '/',
    maxAge: parseDurationMs(config.jwtExpire)
  };
};

const setSessionCookie = (res, token) => {
  res.cookie(COOKIE_NAME, token, cookieOptions());
};

const clearSessionCookie = (res) => {
  const { maxAge, ...options } = cookieOptions();
  res.clearCookie(COOKIE_NAME, options);
};

/** Reads the token from the session cookie or a Bearer header. Returns { token, source }. */
const readToken = (req) => {
  const header = req.headers.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    return { token: header.slice(7).trim(), source: 'header' };
  }
  const cookieToken = req.cookies?.[COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken) {
    return { token: cookieToken, source: 'cookie' };
  }
  return { token: null, source: null };
};

module.exports = {
  COOKIE_NAME,
  signToken,
  verifyToken,
  setSessionCookie,
  clearSessionCookie,
  readToken
};
