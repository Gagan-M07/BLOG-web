/**
 * Error Handling Middleware
 */

class ErrorHandler extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

const errorMiddleware = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.message = err.message || 'Internal Server Error';

  // Wrong MongoDB ID error
  if (err.name === 'CastError') {
    const message = `Invalid ID`;
    err.statusCode = 400;
    err.message = message;
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
    err.statusCode = 400;
    err.message = message;
  }

  // JWT error
  if (err.name === 'JsonWebTokenError') {
    const message = 'Invalid JWT token';
    err.statusCode = 401;
    err.message = message;
  }

  // JWT expired error
  if (err.name === 'TokenExpiredError') {
    const message = 'JWT token has expired';
    err.statusCode = 401;
    err.message = message;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors)
      .map(e => e.message)
      .join(', ');
    err.statusCode = 400;
    err.message = errors;
  }

  const isDevelopment = process.env.NODE_ENV === 'development';
  const safeMessage = err.statusCode >= 500 && !isDevelopment
    ? 'Something went wrong. Please try again later.'
    : err.message;

  res.status(err.statusCode).json({
    success: false,
    message: safeMessage,
    ...(isDevelopment && { stack: err.stack })
  });
};

module.exports = { ErrorHandler, errorMiddleware };
