/**
 * Server Entry Point
 * Initializes database connection and starts Express server
 */

require('dotenv').config();

const app = require('./app');
const { connectDB } = require('./src/config/db');

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;
const NODE_ENV = process.env.NODE_ENV || 'development';

let server;

const validateEnvironment = () => {
  const requiredAlways = ['MONGO_URI', 'JWT_SECRET'];
  const requiredInProduction = ['CORS_ORIGIN'];

  const missing = requiredAlways.filter((key) => !process.env[key]);
  if (NODE_ENV === 'production') {
    missing.push(...requiredInProduction.filter((key) => !process.env[key]));
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
};

const shutdown = (signal) => {
  console.log(`\n\n⛔ Received ${signal}. Shutting down gracefully...`);

  if (!server) {
    process.exit(0);
    return;
  }

  server.close(() => {
    console.log('✅ HTTP server closed');
    process.exit(0);
  });

  setTimeout(() => {
    console.error('❌ Forced shutdown due to timeout');
    process.exit(1);
  }, 10000).unref();
};

// Start server
const startServer = async () => {
  try {
    validateEnvironment();
    // Connect to MongoDB
    await connectDB(MONGO_URI);

    // Start Express server
    server = app.listen(PORT, () => {
      console.log(`\n🚀 Server running on http://localhost:${PORT}`);
      console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}\n`);
    });

    // Graceful shutdown
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught exception:', error);
  shutdown('uncaughtException');
});

process.on('unhandledRejection', (reason) => {
  console.error('❌ Unhandled rejection:', reason);
  shutdown('unhandledRejection');
});

startServer();
