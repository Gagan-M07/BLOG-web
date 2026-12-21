/**
 * Request hardening that is not covered by Helmet.
 */

const crypto = require('crypto');
const { getConfig } = require('../config/env');
const { COOKIE_NAME } = require('../lib/tokens');
const logger = require('../lib/logger');

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Removes MongoDB operator keys ($gt, $where, ...), dotted keys and prototype
 * pollution keys from parsed JSON bodies. Must run AFTER express.json().
 * This is a second line of defence: controllers also use explicit field
 * allowlists and validators.
 */
const sanitizeBody = (req, res, next) => {
  const clean = (value, depth = 0) => {
    if (depth > 10) return undefined;
    if (Array.isArray(value)) return value.map((item) => clean(item, depth + 1));
    if (value && typeof value === 'object') {
      const output = {};
      for (const key of Object.keys(value)) {
        if (key.startsWith('$') || key.includes('.') || FORBIDDEN_KEYS.has(key)) continue;
        output[key] = clean(value[key], depth + 1);
      }
      return output;
    }
    return value;
  };

  if (req.body && typeof req.body === 'object') {
    req.body = clean(req.body);
  }
  next();
};

/**
 * CSRF protection for cookie-authenticated requests.
 *
 * The session cookie is SameSite=Lax, which already stops cross-site form
 * posts in modern browsers. In addition, every state-changing request must
 *   1. carry the custom header "X-Requested-With: XMLHttpRequest" (a cross-site
 *      form cannot set custom headers, and a cross-site fetch with one triggers
 *      a CORS preflight that our CORS policy rejects), and
 *   2. if the browser sends an Origin header, it must be an allowed origin.
 * Requests authenticated with a Bearer header are not vulnerable to CSRF.
 */
const csrfProtection = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  // Even a browser with no cookie must not be tricked into starting a session.
  const sessionAction = /^\/auth\/(register|login|logout|reset-password|mfa\/verify)(?:\/|$)/i.test(req.path);
  if (!sessionAction && !req.cookies?.[COOKIE_NAME]) return next();

  const { allowedOrigins } = getConfig();
  const origin = req.headers.origin;
  if (origin && !allowedOrigins.includes(origin)) {
    logger.warn('CSRF origin rejected', { requestId: req.id, origin });
    return res.status(403).json({ success: false, message: 'Request origin not allowed' });
  }
  if (req.headers['x-requested-with'] !== 'XMLHttpRequest') {
    logger.warn('CSRF header missing', { requestId: req.id, path: safeLogPath(req.originalUrl) });
    return res.status(403).json({ success: false, message: 'Missing CSRF header' });
  }
  return next();
};

// Legacy clients may still send recovery tokens in the URL. Never log those paths.
const safeLogPath = (url) => String(url || '').split('?')[0]
  .replace(/(\/api\/(?:auth\/reset-password|newsletter\/unsubscribe)\/)[^/]+/ig, '$1[redacted]');

/** Assigns a request id and writes one structured log line per request. */
const requestLogger = (req, res, next) => {
  const incoming = req.headers['x-request-id'];
  req.id = typeof incoming === 'string' && /^[\w-]{8,64}$/.test(incoming) ? incoming : crypto.randomUUID();
  res.setHeader('X-Request-Id', req.id);
  const started = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
    const entry = {
      requestId: req.id,
      method: req.method,
      path: safeLogPath(req.originalUrl),
      status: res.statusCode,
      durationMs: Math.round(durationMs),
      ip: req.clientIp,
      userId: req.userId
    };
    if (res.statusCode >= 500) logger.error('request', entry);
    else if (res.statusCode === 429 || res.statusCode === 401 || res.statusCode === 403) logger.warn('request', entry);
    else logger.info('request', entry);
  });
  next();
};

module.exports = { sanitizeBody, csrfProtection, requestLogger, safeLogPath };
