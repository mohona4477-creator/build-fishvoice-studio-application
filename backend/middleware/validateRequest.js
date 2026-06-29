/**
 * Request validation middleware using express-validator
 */

const { validationResult, body, param, query } = require('express-validator');
const { MAX_TEXT_LENGTH, MAX_PREVIEW_TEXT_LENGTH, AUDIO_FORMATS } = require('../config/constants');

/**
 * Validate request and return errors
 */
function validate(req, res, next) {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: errors.array().map(e => ({
        field: e.path,
        message: e.msg,
      })),
    });
  }
  
  next();
}

/**
 * Validation rules for TTS generation
 */
const validateGeneration = [
  body('text')
    .trim()
    .notEmpty()
    .withMessage('Text is required')
    .isLength({ max: MAX_TEXT_LENGTH })
    .withMessage(`Text must be less than ${MAX_TEXT_LENGTH} characters`),
  
  body('voiceId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Voice ID must be a positive integer'),
  
  body('projectId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Project ID must be a positive integer'),
  
  body('title')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Title must be less than 200 characters'),
  
  body('speed')
    .optional()
    .isFloat({ min: 0.5, max: 2.0 })
    .withMessage('Speed must be between 0.5 and 2.0'),
  
  body('temperature')
    .optional()
    .isFloat({ min: 0.1, max: 1.0 })
    .withMessage('Temperature must be between 0.1 and 1.0'),
  
  body('topP')
    .optional()
    .isFloat({ min: 0.1, max: 1.0 })
    .withMessage('Top-P must be between 0.1 and 1.0'),
  
  body('format')
    .optional()
    .isIn(AUDIO_FORMATS)
    .withMessage(`Format must be one of: ${AUDIO_FORMATS.join(', ')}`),
  
  validate,
];

/**
 * Validation rules for preview generation
 */
const validatePreview = [
  body('text')
    .trim()
    .notEmpty()
    .withMessage('Text is required')
    .isLength({ max: MAX_PREVIEW_TEXT_LENGTH })
    .withMessage(`Preview text must be less than ${MAX_PREVIEW_TEXT_LENGTH} characters`),
  
  body('voiceId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Voice ID must be a positive integer'),
  
  validate,
];

/**
 * Validation rules for voice creation
 */
const validateVoice = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Voice name is required')
    .isLength({ max: 100 })
    .withMessage('Voice name must be less than 100 characters'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must be less than 1000 characters'),
  
  body('language')
    .optional()
    .trim()
    .isLength({ min: 2, max: 10 })
    .withMessage('Language code must be 2-10 characters'),
  
  validate,
];

/**
 * Validation rules for project creation
 */
const validateProject = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Project name is required')
    .isLength({ max: 200 })
    .withMessage('Project name must be less than 200 characters'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must be less than 2000 characters'),
  
  body('youtubeUrl')
    .optional()
    .trim()
    .isURL()
    .withMessage('Invalid YouTube URL'),
  
  body('defaultVoiceId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Default voice ID must be a positive integer'),
  
  validate,
];

/**
 * Validation for ID parameters
 */
const validateId = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Invalid ID'),
  
  validate,
];

/**
 * Validation for pagination
 */
const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  validate,
];

/**
 * Validation for settings update
 */
const validateSettings = [
  body('defaultFormat')
    .optional()
    .isIn(AUDIO_FORMATS)
    .withMessage(`Format must be one of: ${AUDIO_FORMATS.join(', ')}`),
  
  body('defaultSpeed')
    .optional()
    .isFloat({ min: 0.5, max: 2.0 })
    .withMessage('Speed must be between 0.5 and 2.0'),
  
  body('defaultTemperature')
    .optional()
    .isFloat({ min: 0.1, max: 1.0 })
    .withMessage('Temperature must be between 0.1 and 1.0'),
  
  body('fishSpeechHost')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Host cannot be empty'),
  
  body('fishSpeechPort')
    .optional()
    .isInt({ min: 1, max: 65535 })
    .withMessage('Port must be between 1 and 65535'),
  
  validate,
];

module.exports = {
  validate,
  validateGeneration,
  validatePreview,
  validateVoice,
  validateProject,
  validateId,
  validatePagination,
  validateSettings,
};
