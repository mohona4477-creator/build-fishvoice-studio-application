/**
 * Centralized error handling middleware
 */

const logger = require('../utils/logger');
const { ERROR_CODES } = require('../config/constants');

/**
 * Custom API Error class
 */
class ApiError extends Error {
  constructor(message, statusCode = 500, code = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Create common errors
 */
const createError = {
  badRequest: (message, code = ERROR_CODES.INVALID_INPUT) => 
    new ApiError(message, 400, code),
  
  notFound: (message, code = ERROR_CODES.FILE_NOT_FOUND) => 
    new ApiError(message, 404, code),
  
  unauthorized: (message) => 
    new ApiError(message, 401, 'UNAUTHORIZED'),
  
  forbidden: (message) => 
    new ApiError(message, 403, 'FORBIDDEN'),
  
  conflict: (message) => 
    new ApiError(message, 409, 'CONFLICT'),
  
  internal: (message, code = 'INTERNAL_ERROR') => 
    new ApiError(message, 500, code),
  
  engineOffline: () => 
    new ApiError('Fish Speech engine is not running', 503, ERROR_CODES.ENGINE_OFFLINE),
  
  voiceNotFound: (id) => 
    new ApiError(`Voice with ID ${id} not found`, 404, ERROR_CODES.VOICE_NOT_FOUND),
  
  projectNotFound: (id) => 
    new ApiError(`Project with ID ${id} not found`, 404, ERROR_CODES.PROJECT_NOT_FOUND),
  
  generationNotFound: (id) => 
    new ApiError(`Generation with ID ${id} not found`, 404, ERROR_CODES.GENERATION_NOT_FOUND),
  
  generationFailed: (message) => 
    new ApiError(message, 500, ERROR_CODES.GENERATION_FAILED),
  
  databaseError: (message) => 
    new ApiError(message, 500, ERROR_CODES.DATABASE_ERROR),
};

/**
 * Error handler middleware
 */
function errorHandler(err, req, res, next) {
  // Log error
  logger.error(`Error: ${err.message}`, {
    path: req.path,
    method: req.method,
    code: err.code,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  // Handle multer errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      error: 'File too large',
      code: 'FILE_TOO_LARGE',
    });
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({
      success: false,
      error: 'Unexpected file field',
      code: 'INVALID_FILE_FIELD',
    });
  }

  // Handle validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: err.message,
      code: ERROR_CODES.INVALID_INPUT,
      details: err.errors,
    });
  }

  // Handle API errors
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.message,
      code: err.code,
    });
  }

  // Handle MySQL errors
  if (err.code && err.code.startsWith('ER_')) {
    return res.status(500).json({
      success: false,
      error: 'Database error',
      code: ERROR_CODES.DATABASE_ERROR,
    });
  }

  // Default error response
  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? 'Internal server error' 
    : err.message;

  res.status(statusCode).json({
    success: false,
    error: message,
    code: err.code || 'INTERNAL_ERROR',
  });
}

/**
 * Not found handler
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: `Route ${req.method} ${req.path} not found`,
    code: 'ROUTE_NOT_FOUND',
  });
}

/**
 * Async handler wrapper
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = {
  ApiError,
  createError,
  errorHandler,
  notFoundHandler,
  asyncHandler,
};
