/**
 * File upload middleware
 */

const { uploadVoice, uploadTemp, uploadMemory } = require('../config/multer');

/**
 * Handle single voice file upload
 */
const handleVoiceUpload = uploadVoice.single('reference_audio');

/**
 * Handle single temp file upload
 */
const handleTempUpload = uploadTemp.single('audio');

/**
 * Handle recording upload (memory storage)
 */
const handleRecordingUpload = uploadMemory.single('recording');

/**
 * Middleware to handle upload errors
 */
function handleUploadError(err, req, res, next) {
  if (err) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File is too large',
        code: 'FILE_TOO_LARGE',
      });
    }
    
    if (err.message === 'Invalid file type. Only audio files are allowed.') {
      return res.status(400).json({
        success: false,
        error: err.message,
        code: 'INVALID_FILE_TYPE',
      });
    }
    
    return res.status(400).json({
      success: false,
      error: err.message,
      code: 'UPLOAD_ERROR',
    });
  }
  
  next();
}

/**
 * Combined upload middleware for voice files
 */
const voiceUpload = (req, res, next) => {
  handleVoiceUpload(req, res, (err) => {
    handleUploadError(err, req, res, next);
  });
};

/**
 * Combined upload middleware for temp files
 */
const tempUpload = (req, res, next) => {
  handleTempUpload(req, res, (err) => {
    handleUploadError(err, req, res, next);
  });
};

/**
 * Combined upload middleware for recordings
 */
const recordingUpload = (req, res, next) => {
  handleRecordingUpload(req, res, (err) => {
    handleUploadError(err, req, res, next);
  });
};

module.exports = {
  voiceUpload,
  tempUpload,
  recordingUpload,
};
