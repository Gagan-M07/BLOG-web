/**
 * Server entry point: validate configuration, connect to MongoDB, then listen.
 * The HTTP server only starts after the database is connected, so Render's
 * health check never routes traffic to an instance that cannot serve it.
 */

require('dotenv').config();

const { validateEnv } = require('./src/config/env');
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
    logger.error('Error during shutdown', { error: error.message });
    exitCode = 1;
  }
  process.exit(exitCode);
};

const start = async () => {
  const config = validateEnv();
  await connectDB(config.mongoUri);

  const app = createApp();
  server = app.listen(config.port, '0.0.0.0', () => {
    logger.info('Server listening', { port: config.port, env: config.nodeEnv });
  });
  // Keep-alive slightly above typical proxy idle timeouts to avoid 502s behind Render's proxy.
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  server.requestTimeout = 30000;
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', { error: reason instanceof Error ? reason.message : String(reason) });
  shutdown('unhandledRejection', 1);
});
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { error: error.message, stack: error.stack });
  shutdown('uncaughtException', 1);
});

start().catch((error) => {
  logger.error('Failed to start server', { error: error.message });
  process.exit(1);
});
