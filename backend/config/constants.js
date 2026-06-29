/**
 * Application constants
 */

module.exports = {
  // Audio formats
  AUDIO_FORMATS: ['wav', 'mp3', 'flac'],
  
  // Supported input audio types for voice cloning
  SUPPORTED_AUDIO_TYPES: [
    'audio/wav',
    'audio/mpeg',
    'audio/mp3',
    'audio/flac',
    'audio/x-flac',
    'audio/m4a',
    'audio/x-m4a',
    'audio/mp4',
    'audio/ogg',
    'audio/webm',
  ],
  
  // File extensions
  AUDIO_EXTENSIONS: ['.wav', '.mp3', '.flac', '.m4a', '.ogg', '.webm'],
  
  // Generation status
  GENERATION_STATUS: {
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    FAILED: 'failed',
  },
  
  // Project status
  PROJECT_STATUS: {
    DRAFT: 'draft',
    IN_PROGRESS: 'in_progress',
    COMPLETED: 'completed',
  },
  
  // Queue status
  QUEUE_STATUS: {
    QUEUED: 'queued',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    FAILED: 'failed',
  },
  
  // Default TTS settings
  DEFAULT_TTS_SETTINGS: {
    speed: 1.0,
    temperature: 0.7,
    topP: 0.8,
    repetitionPenalty: 1.2,
    format: 'wav',
  },
  
  // Limits
  MAX_TEXT_LENGTH: 10000,
  MAX_PREVIEW_TEXT_LENGTH: 200,
  MAX_VOICE_AUDIO_DURATION: 60, // seconds
  MAX_FILE_SIZE: 50 * 1024 * 1024, // 50MB
  
  // Pagination
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  
  // WebSocket events
  WS_EVENTS: {
    PROGRESS: 'progress',
    COMPLETED: 'completed',
    FAILED: 'failed',
    ENGINE_STATUS: 'engine_status',
    QUEUE_UPDATE: 'queue_update',
  },
  
  // Error codes
  ERROR_CODES: {
    ENGINE_OFFLINE: 'ENGINE_OFFLINE',
    VOICE_NOT_FOUND: 'VOICE_NOT_FOUND',
    PROJECT_NOT_FOUND: 'PROJECT_NOT_FOUND',
    GENERATION_NOT_FOUND: 'GENERATION_NOT_FOUND',
    INVALID_INPUT: 'INVALID_INPUT',
    FILE_NOT_FOUND: 'FILE_NOT_FOUND',
    GENERATION_FAILED: 'GENERATION_FAILED',
    QUEUE_FULL: 'QUEUE_FULL',
    DATABASE_ERROR: 'DATABASE_ERROR',
  },
  
  // Storage directories
  STORAGE_DIRS: {
    AUDIO: 'audio',
    PROJECTS: 'audio/projects',
    STANDALONE: 'audio/standalone',
    VOICES: 'voices',
    TEMP: 'temp',
    EXPORTS: 'exports',
  },
};
