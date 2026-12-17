/**
 * Rate limiters (express-rate-limit, in-memory store).
 *
 * The in-memory store is per-instance; this is adequate for a single Render
 * instance. If the API is scaled horizontally, switch to a shared store
 * (e.g. rate-limit-redis) so limits apply across instances.
 */

const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const disabled = () => process.env.NODE_ENV === 'test' && process.env.ENABLE_RATE_LIMIT_IN_TEST !== 'true';

const make = (options) =>
  rateLimit({
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: disabled,
    handler: (req, res, _next, opts) => {
      res.status(opts.statusCode).json({ success: false, message: opts.message });
    },
    ...options
  });

const MINUTE = 60 * 1000;

module.exports = {
  // Every API request, reads included: protects expensive public endpoints from scraping/abuse.
  globalLimiter: make({ windowMs: 15 * MINUTE, limit: 900, message: 'Too many requests. Please slow down and try again shortly.' }),
  // Writes in general.
  writeLimiter: make({
    windowMs: 15 * MINUTE,
    limit: 150,
    skip: (req) => disabled() || ['GET', 'HEAD', 'OPTIONS'].includes(req.method),
    message: 'Too many changes in a short time. Please wait a few minutes.'
  }),
  // Failed logins per IP.
  loginIpLimiter: make({
    windowMs: 15 * MINUTE,
    limit: 20,
    skipSuccessfulRequests: true,
    message: 'Too many sign-in attempts. Please wait 15 minutes and try again.'
  }),
  // Failed logins per account, independent of IP (slows distributed brute force on one account).
  loginAccountLimiter: make({
    windowMs: 15 * MINUTE,
    limit: 8,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => (typeof req.body?.email === 'string' ? `acct:${req.body.email.trim().toLowerCase().slice(0, 254)}` : ipKeyGenerator(req.ip)),
    message: 'Too many sign-in attempts for this account. Please wait 15 minutes or reset your password.'
  }),
  registerLimiter: make({ windowMs: 60 * MINUTE, limit: 10, message: 'Too many accounts created from this network. Try again later.' }),
  passwordResetLimiter: make({ windowMs: 60 * MINUTE, limit: 5, message: 'Too many password reset requests. Try again later.' }),
  searchLimiter: make({ windowMs: MINUTE, limit: 60, message: 'Too many searches. Please wait a moment.' }),
  commentLimiter: make({
    windowMs: 10 * MINUTE,
    limit: 20,
    skip: (req) => disabled() || req.method === 'GET',
    message: 'You are commenting too quickly. Please wait a few minutes.'
  }),
  contactLimiter: make({ windowMs: 60 * MINUTE, limit: 5, message: 'Too many messages sent. Please try again later.' }),
  newsletterLimiter: make({ windowMs: 60 * MINUTE, limit: 10, message: 'Too many subscription requests. Please try again later.' }),
  uploadLimiter: make({ windowMs: 60 * MINUTE, limit: 40, message: 'Upload limit reached. Please try again later.' })
};
