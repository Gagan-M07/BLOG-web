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
const { version } = require('./package.json');

// Initialize express app
const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 400,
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

// Health check route
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'development',
    version
  });
});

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
app.use('/api/auth', authLimiter, authRoutes);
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
