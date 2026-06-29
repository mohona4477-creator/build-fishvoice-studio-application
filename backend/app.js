/**
 * Express application setup
 */

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const logger = require('./utils/logger');

// Import routes
const engineRoutes = require('./routes/engineRoutes');
const ttsRoutes = require('./routes/ttsRoutes');
const voiceRoutes = require('./routes/voiceRoutes');
const projectRoutes = require('./routes/projectRoutes');
const generationRoutes = require('./routes/generationRoutes');
const settingsRoutes = require('./routes/settingsRoutes');

// Create Express app
const app = express();

// Trust proxy (for correct IP in logs behind reverse proxy)
app.set('trust proxy', 1);

// CORS configuration
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Request logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined', {
    stream: {
      write: (message) => logger.info(message.trim()),
    },
  }));
}

// Body parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static file serving for audio files
const storagePath = process.env.STORAGE_PATH || './storage';
app.use('/audio', express.static(path.join(storagePath, 'audio'), {
  setHeaders: (res, filePath) => {
    // Set correct content type for audio files
    const ext = path.extname(filePath).toLowerCase();
    const contentTypes = {
      '.wav': 'audio/wav',
      '.mp3': 'audio/mpeg',
      '.flac': 'audio/flac',
      '.m4a': 'audio/mp4',
    };
    if (contentTypes[ext]) {
      res.setHeader('Content-Type', contentTypes[ext]);
    }
  },
}));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API routes
app.use('/api/engine', engineRoutes);
app.use('/api/tts', ttsRoutes);
app.use('/api/voices', voiceRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/generations', generationRoutes);
app.use('/api/settings', settingsRoutes);

// 404 handler
app.use(notFoundHandler);

// Error handler
app.use(errorHandler);

module.exports = app;
