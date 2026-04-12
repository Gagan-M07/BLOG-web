/**
 * Express App Configuration
 * Sets up middleware, routes, and error handling
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const hpp = require('hpp');
const { errorMiddleware } = require('./src/middleware/errorMiddleware');

// Initialize express app
const app = express();

const isProduction = process.env.NODE_ENV === 'production';
const configuredCorsOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = isProduction
  ? configuredCorsOrigins
  : Array.from(new Set([
      ...configuredCorsOrigins,
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5174'
    ]));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 240,
  skip: (req) => !isProduction || ['GET', 'HEAD', 'OPTIONS'].includes(req.method),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again in a few minutes.'
  }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skip: () => process.env.NODE_ENV !== 'production',
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait and try again.'
  }
});

// ===============================
// 🔧 Middleware Setup
// ===============================

// CORS configuration
app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser clients and same-origin requests
    if (!origin) return callback(null, true);

    const isLocalDevOrigin = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
    if (!isProduction && isLocalDevOrigin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true
}));

app.set('trust proxy', 1);

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    const proto = req.headers['x-forwarded-proto'];
    if (proto && proto !== 'https') {
      return res.status(426).json({
        success: false,
        message: 'HTTPS is required for this endpoint'
      });
    }
    return next();
  });
}

app.use(compression());
// express-mongo-sanitize can mutate req.query and crash on some Express setups.
// Use a safe sanitizer that strips Mongo operators from body/params/query.
app.use((req, res, next) => {
  const sanitize = (value) => {
    if (Array.isArray(value)) return value.map(sanitize);
    if (value && typeof value === 'object') {
      return Object.keys(value).reduce((acc, key) => {
        if (key.startsWith('$') || key.includes('.')) return acc;
        acc[key] = sanitize(value[key]);
        return acc;
      }, {});
    }
    return value;
  };

  if (req.body) req.body = sanitize(req.body);
  if (req.params) req.params = sanitize(req.params);

  // req.query may be read-only in some runtimes; redefine only if writable.
  try {
    req.query = sanitize(req.query || {});
  } catch (_) {
    // ignore if query is not writable; route handlers should still validate inputs.
  }

  next();
});
app.use(hpp());

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

app.use('/api', apiLimiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  req.requestStartAt = Date.now();
  next();
});

// ===============================
// 📋 Routes
// ===============================

// Health check routes
const healthHandler = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API is running',
    environment: process.env.NODE_ENV,
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
};

app.get('/api/health', healthHandler);
app.get('/health', healthHandler);

// Import routes
const authRoutes = require('./src/routes/authRoutes');
const postRoutes = require('./src/routes/postRoutes');
const commentRoutes = require('./src/routes/commentRoutes');
const searchRoutes = require('./src/routes/searchRoutes');
const siteRoutes = require('./src/routes/siteRoutes');
const newsletterRoutes = require('./src/routes/newsletterRoutes');
const collectionRoutes = require('./src/routes/collectionRoutes');
const contactRoutes = require('./src/routes/contactRoutes');

// Register routes
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/site', siteRoutes);
app.use('/api/newsletter', newsletterRoutes);
app.use('/api/collections', collectionRoutes);
app.use('/api/contact', authLimiter, contactRoutes);

// ===============================
// 404 Handler
// ===============================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// ===============================
// Error Handling Middleware (must be last)
// ===============================
app.use(errorMiddleware);

module.exports = app;
