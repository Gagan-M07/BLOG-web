/**
 * Runtime boundary for the owner-only portfolio. It deliberately applies to
 * server.js and maintenance scripts, rather than the reusable app factory
 * (which still supports isolated production-policy tests).
 */
const LOOPBACK_HOST = '127.0.0.1';
const PORTFOLIO_DB = 'wander_world_portfolio';

const isPortfolioUri = (uri) => /^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::\d{1,5})?\/wander_world_portfolio$/i.test(uri || '');

const assertLocalDatabase = (env = process.env) => {
  if (env.NODE_ENV === 'production' || env.RENDER || env.VERCEL) {
    throw new Error('The portfolio is local-only. Cloud/production execution is disabled.');
  }
  if (!isPortfolioUri(env.MONGO_URI)) {
    throw new Error('Use a local MongoDB database named wander_world_portfolio. Run npm run setup:local for instructions.');
  }
};

const assertLocalRuntime = (env = process.env) => {
  assertLocalDatabase(env);
  if (env.PORT !== undefined && env.PORT !== '5000') throw new Error('Use backend PORT=5000 for the local Vite proxy.');
  if (env.TRUST_PROXY !== undefined && env.TRUST_PROXY !== '0') {
    throw new Error('TRUST_PROXY must be 0 for the local-only portfolio.');
  }
  if (env.GATEWAY_SECRET) throw new Error('Remove GATEWAY_SECRET for the local-only portfolio.');
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32 || /replace[-_ ]?with|placeholder|change[-_ ]?me/i.test(env.JWT_SECRET)) {
    throw new Error('Set a unique, randomly generated JWT_SECRET (at least 32 characters).');
  }
  if (env.CORS_ORIGIN && env.CORS_ORIGIN.split(',').some((o) => !/^http:\/\/(?:localhost|127\.0\.0\.1):(?:5173|4173)$/.test(o.trim()))) {
    throw new Error('CORS_ORIGIN may contain only the local frontend origins.');
  }
  if (env.FRONTEND_URL && !/^http:\/\/(?:localhost|127\.0\.0\.1):(?:5173|4173)$/.test(env.FRONTEND_URL)) {
    throw new Error('FRONTEND_URL must point to the local frontend.');
  }
  if (env.REQUIRE_ADMIN_MFA === 'true' && !/^[a-f0-9]{64}$/i.test(env.MFA_ENCRYPTION_KEY || '')) {
    throw new Error('MFA_ENCRYPTION_KEY is required when admin MFA is enabled. Generate a random 32-byte hex key.');
  }
};

// Host validation helps stop DNS rebinding against a browser on the owner's PC.
const localHostOnly = (req, res, next) => {
  const host = req.headers.host || '';
  if (!/^(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$/i.test(host)) {
    return res.status(403).json({ success: false, message: 'This API is only available on localhost.' });
  }
  return next();
};

module.exports = { LOOPBACK_HOST, PORTFOLIO_DB, isPortfolioUri, assertLocalDatabase, assertLocalRuntime, localHostOnly };
