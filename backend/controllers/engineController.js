/**
 * Engine controller
 * Handles Fish Speech engine status and control
 */

const fishSpeechService = require('../services/fishSpeechService');
const progressHandler = require('../websocket/progressHandler');
const { asyncHandler } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

/**
 * Get engine status
 * GET /api/engine/status
 */
const getStatus = asyncHandler(async (req, res) => {
  const status = await fishSpeechService.getStatus();
  
  res.json({
    success: true,
    data: status,
  });
});

/**
 * Start engine
 * POST /api/engine/start
 */
const startEngine = asyncHandler(async (req, res) => {
  // Check if already running
  const currentStatus = await fishSpeechService.getStatus();
  if (currentStatus.running) {
    return res.json({
      success: true,
      message: 'Engine is already running',
      data: currentStatus,
    });
  }

  logger.info('Starting Fish Speech engine via API...');

  try {
    await fishSpeechService.startEngine();
    
    const status = await fishSpeechService.getStatus();
    
    // Notify all clients
    progressHandler.sendEngineStatus(status);

    res.json({
      success: true,
      message: 'Engine started successfully',
      data: status,
    });

  } catch (error) {
    logger.error('Failed to start engine:', error.message);
    
    res.status(500).json({
      success: false,
      error: 'Failed to start engine',
      message: error.message,
    });
  }
});

/**
 * Stop engine
 * POST /api/engine/stop
 */
const stopEngine = asyncHandler(async (req, res) => {
  // Check if already stopped
  const currentStatus = await fishSpeechService.getStatus();
  if (!currentStatus.running) {
    return res.json({
      success: true,
      message: 'Engine is already stopped',
    });
  }

  logger.info('Stopping Fish Speech engine via API...');

  try {
    await fishSpeechService.stopEngine();
    
    // Notify all clients
    progressHandler.sendEngineStatus({ running: false });

    res.json({
      success: true,
      message: 'Engine stopped successfully',
    });

  } catch (error) {
    logger.error('Failed to stop engine:', error.message);
    
    res.status(500).json({
      success: false,
      error: 'Failed to stop engine',
      message: error.message,
    });
  }
});

/**
 * Get engine logs
 * GET /api/engine/logs
 */
const getLogs = asyncHandler(async (req, res) => {
  const count = parseInt(req.query.count) || 100;
  const logs = fishSpeechService.getLogs(count);
  
  res.json({
    success: true,
    data: logs,
  });
});

/**
 * Test connection to Fish Speech
 * GET /api/engine/test
 */
const testConnection = asyncHandler(async (req, res) => {
  const isHealthy = await fishSpeechService.checkHealth();
  
  res.json({
    success: true,
    data: {
      connected: isHealthy,
      baseURL: fishSpeechService.baseURL,
    },
  });
});

module.exports = {
  getStatus,
  startEngine,
  stopEngine,
  getLogs,
  testConnection,
};
