/**
 * Server entry point
 */

// Load environment variables
require('dotenv').config();

const http = require('http');
const app = require('./app');
const db = require('./config/db');
const storageService = require('./services/storageService');
const queueService = require('./services/queueService');
const progressHandler = require('./websocket/progressHandler');
const logger = require('./utils/logger');
const cron = require('node-cron');

// Create HTTP server
const server = http.createServer(app);

// Initialize WebSocket
progressHandler.initialize(server);

// Connect queue service events to WebSocket
queueService.on('progress', (data) => {
  progressHandler.sendProgress(data.jobId, data.percent, data.message, data.status);
});

queueService.on('completed', (data) => {
  progressHandler.sendCompleted(data.jobId, data.generationId, data.result);
});

queueService.on('failed', (data) => {
  progressHandler.sendFailed(data.jobId, data.generationId, data.error);
});

queueService.on('queue_update', (data) => {
  progressHandler.sendQueueUpdate(data);
});

// Server port
const PORT = process.env.PORT || 5000;

// Graceful shutdown
async function gracefulShutdown(signal) {
  logger.info(`${signal} received, shutting down gracefully...`);
  
  // Stop accepting new connections
  server.close(async () => {
    logger.info('HTTP server closed');
    
    // Close WebSocket
    progressHandler.close();
    
    // Close database
    await db.close();
    
    logger.info('Shutdown complete');
    process.exit(0);
  });

  // Force close after 10 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
}

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Start server
async function start() {
  try {
    // Test database connection
    const dbConnected = await db.testConnection();
    if (!dbConnected) {
      logger.warn('Database connection failed - running in standalone mode');
    }

    // Initialize storage directories
    await storageService.initialize();
    logger.info('Storage initialized');

    // Reset any stuck jobs
    if (dbConnected) {
      await queueService.resetStuckJobs();
    }

    // Schedule cleanup job (daily at 3 AM)
    cron.schedule('0 3 * * *', async () => {
      logger.info('Running scheduled cleanup...');
      const results = await storageService.cleanup();
      logger.info(`Cleanup completed: ${results.deletedCount} files deleted`);
    });

    // Start server
    server.listen(PORT, () => {
      logger.info(`
╔════════════════════════════════════════════════════════╗
║                                                        ║
║   🐟 FishVoice Studio Backend                          ║
║                                                        ║
║   Server running on http://localhost:${PORT}              ║
║   WebSocket on ws://localhost:${PORT}/ws                  ║
║                                                        ║
║   Environment: ${process.env.NODE_ENV || 'development'}                          ║
║   Database: ${dbConnected ? 'Connected' : 'Not connected (standalone mode)'}                          ║
║                                                        ║
╚════════════════════════════════════════════════════════╝
      `);
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server
start();
