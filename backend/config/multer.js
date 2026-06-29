/**
 * Multer configuration for file uploads
 */

const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { SUPPORTED_AUDIO_TYPES, AUDIO_EXTENSIONS, MAX_FILE_SIZE } = require('./constants');

// Storage path
const storagePath = process.env.STORAGE_PATH || './storage';

/**
 * Create storage configuration for voices
 */
const voiceStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(storagePath, 'voices'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `voice_${uuidv4()}${ext}`;
    cb(null, filename);
  },
});

/**
 * Create storage configuration for temporary files
 */
const tempStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(storagePath, 'temp'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `temp_${uuidv4()}${ext}`;
    cb(null, filename);
  },
});

/**
 * File filter for audio files
 */
const audioFileFilter = (req, file, cb) => {
  // Check MIME type
  if (SUPPORTED_AUDIO_TYPES.includes(file.mimetype)) {
    cb(null, true);
    return;
  }
  
  // Check extension as fallback
  const ext = path.extname(file.originalname).toLowerCase();
  if (AUDIO_EXTENSIONS.includes(ext)) {
    cb(null, true);
    return;
  }
  
  cb(new Error('Invalid file type. Only audio files are allowed.'), false);
};

/**
 * Voice upload middleware
 */
const uploadVoice = multer({
  storage: voiceStorage,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: audioFileFilter,
});

/**
 * Temp upload middleware
 */
const uploadTemp = multer({
  storage: tempStorage,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: audioFileFilter,
});

/**
 * Memory storage for small files (recordings)
 */
const memoryStorage = multer.memoryStorage();

const uploadMemory = multer({
  storage: memoryStorage,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: audioFileFilter,
});

module.exports = {
  uploadVoice,
  uploadTemp,
  uploadMemory,
  voiceStorage,
  tempStorage,
};
