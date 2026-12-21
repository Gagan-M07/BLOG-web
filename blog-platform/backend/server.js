/**
 * Server entry point: validate configuration, connect to MongoDB, then listen.
 * The HTTP server only starts after the database is connected, so Render's
 * health check never routes traffic to an instance that cannot serve it.
 */

require('dotenv').config();

const { validateEnv } = require('./src/config/env');
const { assertLocalRuntime, LOOPBACK_HOST } = require('./src/config/localPortfolio');
const { connectDB, disconnectDB } = require('./src/config/db');
const createApp = require('./app');
const logger = require('./src/lib/logger');

let server;
let shuttingDown = false;

const shutdown = async (signal, exitCode = 0) => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info('Shutting down', { signal });

  const forceExit = setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
  forceExit.unref();

  try {
    if (server) await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  } catch (error) {
    logger.error('Error during shutdown', { errorType: error.name, code: error.code });
    exitCode = 1;
  }
  process.exit(exitCode);
};

const start = async () => {
  try { assertLocalRuntime(); } catch (error) {
    logger.error('Local portfolio configuration rejected', { message: error.message });
    process.exit(1);
  }
  const config = validateEnv();
  if (config.requireEmailVerification && !require('./src/services/emailService').isEmailConfigured()) {
    logger.error('Email verification is required but SMTP is not configured: new accounts cannot publish, comment or upload until it is');
  }
  await connectDB(config.mongoUri);

  const app = createApp({ localOnly: true });
  server = app.listen(config.port, LOOPBACK_HOST, () => {
    logger.info('Private portfolio API listening', { host: LOOPBACK_HOST, port: config.port, env: config.nodeEnv });
  });
  // Keep-alive slightly above typical proxy idle timeouts to avoid 502s behind Render's proxy.
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  server.requestTimeout = 30000;
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', { errorType: reason instanceof Error ? reason.name : 'NonError' });
  shutdown('unhandledRejection', 1);
});
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { errorType: error.name, code: error.code });
  shutdown('uncaughtException', 1);
});

start().catch((error) => {
  // Validation messages contain variable names only; connection errors can contain secrets.
  const validationMessage = error.message?.startsWith('Invalid environment configuration:') ? error.message : undefined;
  logger.error('Failed to start server', { errorType: error.name, code: error.code, validationMessage });
  process.exit(1);
});
