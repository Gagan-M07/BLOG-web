/**
 * Centralised environment configuration.
 *
 * Every environment variable the backend reads is listed here, so there is a
 * single place to see what the server needs. `validateEnv()` is called once at
 * start-up (server.js) and fails fast with a clear message instead of letting
 * the app crash later with a confusing error.
 */

const DEV_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173'
];

const list = (value) =>
  String(value || '')
    .split(',')
    .map((item) => item.trim().replace(/\/$/, ''))
    .filter(Boolean);

const getConfig = () => {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';
  const isTest = nodeEnv === 'test';
  const corsOrigins = list(process.env.CORS_ORIGIN);
  const frontendUrl = (process.env.FRONTEND_URL || corsOrigins[0] || 'http://localhost:5173').replace(/\/$/, '');

  return {
    nodeEnv,
    isProduction,
    isTest,
    port: Number(process.env.PORT) || 5000,
    mongoUri: process.env.MONGO_URI,
    jwtSecret: process.env.JWT_SECRET,
    jwtExpire: process.env.JWT_EXPIRE || '7d',
    // Origins allowed to call the API from a browser (CORS + CSRF origin check).
    allowedOrigins: isProduction ? corsOrigins : Array.from(new Set([...corsOrigins, ...DEV_ORIGINS])),
    frontendUrl,
    // Trust only the nearest proxy by default; direct Render traffic can bypass Vercel.
    trustProxy: process.env.TRUST_PROXY !== undefined ? Number(process.env.TRUST_PROXY) : (isProduction ? 1 : 0),
    // "lax" works when the frontend reaches the API on the same site (Vercel rewrite, recommended).
    // "none" is only needed if the browser calls the Render domain directly from another site.
    cookieSameSite: ['lax', 'strict', 'none'].includes(String(process.env.COOKIE_SAMESITE).toLowerCase())
      ? String(process.env.COOKIE_SAMESITE).toLowerCase()
      : 'lax',
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      apiSecret: process.env.CLOUDINARY_API_SECRET
    },
    smtp: {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT) || 465,
      user: process.env.SMTP_EMAIL,
      pass: process.env.SMTP_PASSWORD,
      from: process.env.SMTP_FROM || process.env.SMTP_EMAIL
    },
    contactReceiver: process.env.CONTACT_RECEIVER_EMAIL || process.env.SMTP_EMAIL,
    // Admins must use an authenticator app. On by default in production; set REQUIRE_ADMIN_MFA=false to opt out.
    requireAdminMfa: process.env.REQUIRE_ADMIN_MFA !== undefined
      ? String(process.env.REQUIRE_ADMIN_MFA).toLowerCase() === 'true'
      : isProduction,
    // 32-byte hex key that encrypts authenticator secrets at rest.
    mfaEncryptionKey: process.env.MFA_ENCRYPTION_KEY || '',
    // New accounts must confirm their email before publishing, commenting or uploading.
    // Always on in production. REQUIRE_EMAIL_VERIFICATION=false is a development-only bypass.
    requireEmailVerification: process.env.REQUIRE_EMAIL_VERIFICATION !== undefined
      ? String(process.env.REQUIRE_EMAIL_VERIFICATION).toLowerCase() !== 'false'
      : true,
    // Shared secret that the Vercel rewrite adds to every /api request (x-ww-gateway header).
    // Only requests carrying it may name the visitor's IP; everyone else is limited by the
    // address that actually connected to Render. Empty = no gateway is trusted.
    gatewaySecret: process.env.GATEWAY_SECRET || ''
  };
};

const isProductionOrigin = (origin) => {
  try {
    const url = new URL(origin);
    return url.protocol === 'https:' && url.origin === origin
      && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  } catch { return false; }
};

const validateEnv = () => {
  const config = getConfig();
  const problems = [];

  if (!config.mongoUri) problems.push('MONGO_URI is required');
  if (!config.jwtSecret) {
    problems.push('JWT_SECRET is required');
  } else if (config.isProduction && (config.jwtSecret.length < 32 || /replace[-_ ]?with|change[-_ ]?me|placeholder|your[-_ ]?jwt/i.test(config.jwtSecret))) {
    problems.push('JWT_SECRET must be a random secret of at least 32 characters, not a placeholder');
  }
  if (config.isProduction && config.allowedOrigins.length === 0) {
    problems.push('CORS_ORIGIN must list the deployed frontend origin(s) in production');
  }
  if (config.isProduction && config.allowedOrigins.some((origin) => !isProductionOrigin(origin))) {
    problems.push('CORS_ORIGIN must contain exact HTTPS origins (no paths, credentials or localhost)');
  }
  if (config.isProduction && (!isProductionOrigin(config.frontendUrl) || !config.allowedOrigins.includes(config.frontendUrl))) {
    problems.push('FRONTEND_URL must be an HTTPS origin listed in CORS_ORIGIN');
  }
  const expiry = /^(\d+)([smhd])$/.exec(config.jwtExpire);
  if (!expiry || Number(expiry[1]) * {s: 1, m: 60, h: 3600, d: 86400}[expiry[2]] < 60 ||
      Number(expiry[1]) * {s: 1, m: 60, h: 3600, d: 86400}[expiry[2]] > 30 * 86400) {
    problems.push('JWT_EXPIRE must be a duration from 1m to 30d, e.g. 7d');
  }
  if (config.allowedOrigins.includes('*')) {
    problems.push('CORS_ORIGIN must not be "*" because the API uses credentials');
  }
  if (!Number.isInteger(config.trustProxy) || config.trustProxy < 0 || config.trustProxy > 5) {
    problems.push('TRUST_PROXY must be an integer between 0 and 5');
  }
  if (config.mfaEncryptionKey && !/^[a-f0-9]{64}$/i.test(config.mfaEncryptionKey)) {
    problems.push('MFA_ENCRYPTION_KEY must be 64 hex characters (32 random bytes)');
  }
  if (config.isProduction && config.requireAdminMfa && !config.mfaEncryptionKey) {
    problems.push('MFA_ENCRYPTION_KEY is required while REQUIRE_ADMIN_MFA is on');
  }

  if (config.isProduction && !config.requireEmailVerification) {
    problems.push('REQUIRE_EMAIL_VERIFICATION=false is only allowed outside production');
  }
  if (config.gatewaySecret && (config.gatewaySecret.length < 32 || !/^[A-Za-z0-9_-]+$/.test(config.gatewaySecret))) {
    problems.push('GATEWAY_SECRET must be at least 32 letters, digits, "-" or "_" (e.g. openssl rand -hex 32)');
  }

  if (problems.length > 0) {
    throw new Error(`Invalid environment configuration:\n - ${problems.join('\n - ')}`);
  }
  return config;
};

module.exports = { getConfig, validateEnv };
