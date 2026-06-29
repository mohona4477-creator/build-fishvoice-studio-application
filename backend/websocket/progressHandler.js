/**
 * WebSocket handler for real-time progress updates
 */

const WebSocket = require('ws');
const logger = require('../utils/logger');
const { WS_EVENTS } = require('../config/constants');

class ProgressHandler {
  constructor() {
    this.wss = null;
    this.clients = new Set();
  }

  /**
   * Initialize WebSocket server
   * @param {http.Server} server - HTTP server instance
   */
  initialize(server) {
    this.wss = new WebSocket.Server({ 
      server,
      path: '/ws',
    });

    this.wss.on('connection', (ws, req) => {
      const clientIp = req.socket.remoteAddress;
      logger.info(`WebSocket client connected: ${clientIp}`);
      
      this.clients.add(ws);

      // Send initial connection message
      this.send(ws, {
        event: 'connected',
        message: 'Connected to FishVoice Studio',
        timestamp: new Date().toISOString(),
      });

      // Handle client messages
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleMessage(ws, message);
        } catch (error) {
          logger.error('Invalid WebSocket message:', error.message);
        }
      });

      // Handle client disconnect
      ws.on('close', () => {
        logger.info(`WebSocket client disconnected: ${clientIp}`);
        this.clients.delete(ws);
      });

      // Handle errors
      ws.on('error', (error) => {
        logger.error('WebSocket error:', error.message);
        this.clients.delete(ws);
      });

      // Ping to keep connection alive
      ws.isAlive = true;
      ws.on('pong', () => {
        ws.isAlive = true;
      });
    });

    // Heartbeat to detect dead connections
    this.heartbeatInterval = setInterval(() => {
      this.wss.clients.forEach((ws) => {
        if (ws.isAlive === false) {
          this.clients.delete(ws);
          return ws.terminate();
        }
        
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);

    logger.info('WebSocket server initialized');
  }

  /**
   * Handle incoming client messages
   * @param {WebSocket} ws - Client socket
   * @param {Object} message - Parsed message
   */
  handleMessage(ws, message) {
    switch (message.event) {
      case 'ping':
        this.send(ws, { event: 'pong', timestamp: new Date().toISOString() });
        break;
      
      case 'subscribe':
        // Could implement room/channel subscriptions here
        ws.subscriptions = ws.subscriptions || new Set();
        ws.subscriptions.add(message.channel);
        break;
      
      case 'unsubscribe':
        if (ws.subscriptions) {
          ws.subscriptions.delete(message.channel);
        }
        break;
      
      default:
        logger.debug('Unknown WebSocket message:', message);
    }
  }

  /**
   * Send message to specific client
   * @param {WebSocket} ws - Client socket
   * @param {Object} data - Data to send
   */
  send(ws, data) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }

  /**
   * Broadcast message to all clients
   * @param {string} event - Event name
   * @param {Object} data - Event data
   */
  broadcast(event, data) {
    const message = JSON.stringify({
      event,
      ...data,
      timestamp: new Date().toISOString(),
    });

    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  /**
   * Send progress update
   * @param {string} jobId - Job ID
   * @param {number} percent - Progress percentage
   * @param {string} message - Progress message
   * @param {string} status - Job status
   * @param {Object} extra - Additional data
   */
  sendProgress(jobId, percent, message, status, extra = {}) {
    this.broadcast(WS_EVENTS.PROGRESS, {
      jobId,
      percent,
      message,
      status,
      ...extra,
    });
  }

  /**
   * Send generation completed event
   * @param {string} jobId - Job ID
   * @param {number} generationId - Generation ID
   * @param {Object} result - Generation result
   */
  sendCompleted(jobId, generationId, result) {
    this.broadcast(WS_EVENTS.COMPLETED, {
      jobId,
      generationId,
      result,
    });
  }

  /**
   * Send generation failed event
   * @param {string} jobId - Job ID
   * @param {number} generationId - Generation ID
   * @param {string} error - Error message
   */
  sendFailed(jobId, generationId, error) {
    this.broadcast(WS_EVENTS.FAILED, {
      jobId,
      generationId,
      error,
    });
  }

  /**
   * Send engine status update
   * @param {Object} status - Engine status
   */
  sendEngineStatus(status) {
    this.broadcast(WS_EVENTS.ENGINE_STATUS, { status });
  }

  /**
   * Send queue update
   * @param {Object} update - Queue update data
   */
  sendQueueUpdate(update) {
    this.broadcast(WS_EVENTS.QUEUE_UPDATE, update);
  }

  /**
   * Get number of connected clients
   * @returns {number}
   */
  getClientCount() {
    return this.clients.size;
  }

  /**
   * Close WebSocket server
   */
  close() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    if (this.wss) {
      this.wss.close();
    }

    logger.info('WebSocket server closed');
  }
}

// Singleton instance
const progressHandler = new ProgressHandler();

module.exports = progressHandler;
