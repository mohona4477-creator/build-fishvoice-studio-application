/**
 * Simple logging utility
 */

const LOG_LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const currentLevel = LOG_LEVELS[process.env.LOG_LEVEL] || LOG_LEVELS.info;

/**
 * Format log message with timestamp
 */
function formatMessage(level, message, ...args) {
  const timestamp = new Date().toISOString();
  const formattedArgs = args.map(arg => {
    if (typeof arg === 'object') {
      return JSON.stringify(arg, null, 2);
    }
    return arg;
  }).join(' ');
  
  return `[${timestamp}] [${level.toUpperCase()}] ${message} ${formattedArgs}`.trim();
}

/**
 * Log error message
 */
function error(message, ...args) {
  if (currentLevel >= LOG_LEVELS.error) {
    console.error(formatMessage('error', message, ...args));
  }
}

/**
 * Log warning message
 */
function warn(message, ...args) {
  if (currentLevel >= LOG_LEVELS.warn) {
    console.warn(formatMessage('warn', message, ...args));
  }
}

/**
 * Log info message
 */
function info(message, ...args) {
  if (currentLevel >= LOG_LEVELS.info) {
    console.log(formatMessage('info', message, ...args));
  }
}

/**
 * Log debug message
 */
function debug(message, ...args) {
  if (currentLevel >= LOG_LEVELS.debug) {
    console.log(formatMessage('debug', message, ...args));
  }
}

module.exports = {
  error,
  warn,
  info,
  debug,
};
