/**
 * MongoDB connection lifecycle (Mongoose).
 */

const mongoose = require('mongoose');
const logger = require('../lib/logger');

mongoose.set('strictQuery', true);

const connectDB = async (mongoUri) => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 10
  });

  logger.info('MongoDB connected', { host: mongoose.connection.host, db: mongoose.connection.name });

  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
  mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));
  mongoose.connection.on('error', (error) => logger.error('MongoDB error', { errorType: error.name, code: error.code }));

  return mongoose.connection;
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

const isDatabaseReady = () => mongoose.connection.readyState === 1;

module.exports = { connectDB, disconnectDB, isDatabaseReady };
