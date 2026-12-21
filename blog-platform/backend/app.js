/**
 * Express application: middleware pipeline, routes and error handling.
 *
 * Middleware order matters:
 *   1. request id + logging      (so every later log line can be correlated)
 *   2. security headers / CORS   (rejects disallowed origins early)
 *   3. HTTPS enforcement
 *   4. compression
 *   5. cookie + body parsing     (bodies must be parsed BEFORE they are sanitized)
 *   6. body sanitization         (strips $operators / prototype keys from parsed JSON)
 *   7. CSRF check, rate limits   (need cookies, body and method)
 *   8. routes
 *   9. 404 + error handler       (always last)
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const { getConfig } = require('./src/config/env');
const { isDatabaseReady } = require('./src/config/db');
const { errorMiddleware } = require('./src/middleware/errorMiddleware');
const { sanitizeBody, csrfProtection, requestLogger } = require('./src/middleware/securityMiddleware');
const { authMiddleware, requireVerifiedEmail } = require('./src/middleware/authMiddleware');
const { clientIpMiddleware } = require('./src/lib/clientIp');
const { globalLimiter, writeLimiter, uploadLimiter } = require('./src/middleware/rateLimiters');

const createApp = ({ localOnly = false } = {}) => {
  const config = getConfig();
  const app = express();

  app.disable('x-powered-by');
  if (localOnly) {
    app.use(require('./src/config/localPortfolio').localHostOnly);
    app.use((_req, res, next) => { res.set('X-Robots-Tag', 'noindex, nofollow'); next(); });
  }
  // Render terminates TLS in a proxy; trusting exactly N hops makes req.ip / req.secure correct
  // without letting clients spoof X-Forwarded-For beyond those hops.
  app.set('trust proxy', config.trustProxy);
  // Express 5 default ("simple") query parser: no nested objects, so ?a[$ne]=x stays a plain string key.
  app.set('query parser', 'simple');

  app.use(clientIpMiddleware);
  app.use(requestLogger);

  app.use(
    helmet({
      // The API only returns JSON, so the strictest CSP applies.
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
      crossOriginResourcePolicy: { policy: 'same-site' },
      hsts: config.isProduction ? { maxAge: 31536000, includeSubDomains: true } : false,
      referrerPolicy: { policy: 'no-referrer' }
    })
  );
  app.use((req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(
    cors({
      origin: (origin, callback) => {
        // Requests without Origin are same-origin or non-browser clients.
        if (!origin || config.allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Request-Id'],
      exposedHeaders: ['X-Request-Id'],
      maxAge: 600
    })
  );

  if (config.isProduction) {
    app.use((req, res, next) => {
      if (req.secure || req.path === '/api/health' || req.path === '/health' || req.path === '/api/ready') return next();
      return res.status(426).json({ success: false, message: 'HTTPS is required' });
    });
  }

  app.use(compression());
  app.use(cookieParser());

  // Reject abuse and cross-site writes before reading/parsing potentially large bodies.
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', globalLimiter, writeLimiter, csrfProtection);

  // Image requests must authenticate and respect the upload quota before parsing.
  app.post('/api/uploads/image', authMiddleware, requireVerifiedEmail, uploadLimiter, express.json({ limit: '8mb' }));
  // Profile edits stay open to everyone; only a new avatar image (Cloudinary upload) needs a confirmed email.
  app.put('/api/auth/profile', authMiddleware, uploadLimiter, express.json({ limit: '3mb' }),
    (req, res, next) => (req.body?.avatarData ? requireVerifiedEmail(req, res, next) : next()));
  app.use(express.json({ limit: '200kb' }));
  app.use(express.urlencoded({ extended: false, limit: '50kb' }));
  app.use(sanitizeBody);

  // ---------- Health ----------
  // Liveness: the process is up. Used by Render's health check and uptime monitors.
  const health = (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.status(200).json({
      success: true,
      status: 'ok',
      database: isDatabaseReady() ? 'connected' : 'disconnected',
      // "gateway" when the request came through the Vercel rewrite with a valid secret. Never the IP itself.
      clientIpSource: req.clientIpSource,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    });
  };
  app.get('/api/health', health);
  app.get('/health', health);
  // Readiness: the app can serve real traffic (database reachable).
  app.get('/api/ready', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const ready = isDatabaseReady();
    res.status(ready ? 200 : 503).json({ success: ready, status: ready ? 'ready' : 'not_ready' });
  });

  app.use('/api/auth', require('./src/routes/authRoutes'));
  app.use('/api/users', require('./src/routes/userRoutes'));
  app.use('/api/posts', require('./src/routes/postRoutes'));
  app.use('/api/comments', require('./src/routes/commentRoutes'));
  app.use('/api/search', require('./src/routes/searchRoutes'));
  app.use('/api/site', require('./src/routes/siteRoutes'));
  app.use('/api/newsletter', require('./src/routes/newsletterRoutes'));
  app.use('/api/collections', require('./src/routes/collectionRoutes'));
  app.use('/api/contact', require('./src/routes/contactRoutes'));
  app.use('/api/uploads', require('./src/routes/uploadRoutes'));
  app.use('/api/admin', require('./src/routes/adminRoutes'));
  app.use('/api/seo', require('./src/routes/seoRoutes'));

  app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
  });

  app.use(errorMiddleware);
  return app;
};

module.exports = createApp;
