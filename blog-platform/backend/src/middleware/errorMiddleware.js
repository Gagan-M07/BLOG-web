/**
 * Central error handler. Converts known errors to safe 4xx responses and hides
 * internal details of 5xx errors in production.
 */

const logger = require('../lib/logger');

// eslint-disable-next-line no-unused-vars
const errorMiddleware = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';
  let details = err.details;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid identifier';
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'Value';
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = details.map((d) => d.message).join(', ');
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON body';
  } else if (err.message && err.message.startsWith('CORS blocked')) {
    statusCode = 403;
    message = 'Origin not allowed';
  }

  if (statusCode >= 500) {
    logger.error('Unhandled error', { requestId: req.id, errorType: err.name, code: err.code, statusCode });
  }

  const isDevelopment = process.env.NODE_ENV === 'development';
  const safeMessage = statusCode >= 500 && !isDevelopment ? 'Something went wrong. Please try again later.' : message;

  res.status(statusCode).json({
    success: false,
    message: safeMessage,
    ...(details && statusCode < 500 ? { errors: details } : {}),
    requestId: req.id,
    ...(isDevelopment && statusCode >= 500 ? { stack: err.stack } : {})
  });
};

module.exports = { errorMiddleware };
