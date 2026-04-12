/**
 * Environment configuration with validation
 * Ensures all required environment variables are set
 */

const requiredEnvVars = [
  'MONGO_URI',
  'JWT_SECRET',
  'PORT'
];

const optionalEnvVars = {
  'NODE_ENV': 'development',
  'JWT_EXPIRE': '7d',
  'CORS_ORIGIN': 'http://localhost:5173',
  'CLOUDINARY_CLOUD_NAME': '',
  'CLOUDINARY_API_KEY': '',
  'CLOUDINARY_API_SECRET': '',
  'REDIS_URL': 'redis://localhost:6379',
  'SMTP_EMAIL': '',
  'SMTP_PASSWORD': ''
};

// Validate required environment variables
const validateEnv = () => {
  const missingVars = requiredEnvVars.filter(
    envVar => !process.env[envVar]
  );

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVars.join(', ')}`
    );
  }
};

// Get environment configuration
const getEnvConfig = () => {
  validateEnv();

  return {
    NODE_ENV: process.env.NODE_ENV || 'development',
    PORT: process.env.PORT,
    MONGO_URI: process.env.MONGO_URI,
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_EXPIRE: process.env.JWT_EXPIRE || '7d',
    CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
    SMTP_EMAIL: process.env.SMTP_EMAIL,
    SMTP_PASSWORD: process.env.SMTP_PASSWORD,
    isDevelopment: process.env.NODE_ENV !== 'production',
    isProduction: process.env.NODE_ENV === 'production'
  };
};

module.exports = getEnvConfig;
