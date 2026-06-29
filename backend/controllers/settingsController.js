/**
 * Settings controller
 * Handles application settings
 */

const db = require('../config/db');
const storageService = require('../services/storageService');
const { asyncHandler } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

/**
 * Get all settings
 * GET /api/settings
 */
const getSettings = asyncHandler(async (req, res) => {
  const settings = await db.query('SELECT setting_key, setting_value FROM settings');
  
  // Convert to object
  const settingsObj = {};
  for (const setting of settings) {
    // Parse value based on type
    let value = setting.setting_value;
    
    // Try to parse as number
    if (!isNaN(value) && value !== '') {
      value = parseFloat(value);
    }
    // Parse booleans
    else if (value === 'true') {
      value = true;
    }
    else if (value === 'false') {
      value = false;
    }
    
    settingsObj[setting.setting_key] = value;
  }

  // Get storage stats
  const storageStats = await storageService.getStorageStats();

  res.json({
    success: true,
    data: {
      ...settingsObj,
      storageUsed: storageStats.total,
      storageMax: storageStats.maxBytes,
      storageBreakdown: storageStats.breakdown,
    },
  });
});

/**
 * Update settings
 * PUT /api/settings
 */
const updateSettings = asyncHandler(async (req, res) => {
  const updates = req.body;

  // Valid setting keys that can be updated
  const validKeys = [
    'default_format',
    'default_speed',
    'default_temperature',
    'default_top_p',
    'default_repetition_penalty',
    'theme',
    'auto_start_engine',
    'max_storage_gb',
    'fish_speech_host',
    'fish_speech_port',
    'auto_cleanup_days',
  ];

  const updatedKeys = [];

  for (const [key, value] of Object.entries(updates)) {
    // Convert camelCase to snake_case
    const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
    
    if (validKeys.includes(snakeKey)) {
      // Upsert setting
      await db.query(
        `INSERT INTO settings (setting_key, setting_value) 
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = ?`,
        [snakeKey, String(value), String(value)]
      );
      updatedKeys.push(snakeKey);
    }
  }

  logger.info(`Settings updated: ${updatedKeys.join(', ')}`);

  // Return updated settings
  const settings = await db.query('SELECT setting_key, setting_value FROM settings');
  
  const settingsObj = {};
  for (const setting of settings) {
    let value = setting.setting_value;
    if (!isNaN(value) && value !== '') {
      value = parseFloat(value);
    } else if (value === 'true') {
      value = true;
    } else if (value === 'false') {
      value = false;
    }
    settingsObj[setting.setting_key] = value;
  }

  res.json({
    success: true,
    message: `Updated ${updatedKeys.length} settings`,
    data: settingsObj,
  });
});

/**
 * Run cleanup
 * POST /api/settings/cleanup
 */
const runCleanup = asyncHandler(async (req, res) => {
  const { maxAgeDays } = req.body;
  
  const results = await storageService.cleanup(maxAgeDays);

  logger.info(`Manual cleanup: ${results.deletedCount} files deleted`);

  res.json({
    success: true,
    message: `Cleanup completed`,
    data: results,
  });
});

/**
 * Reset to defaults
 * POST /api/settings/reset
 */
const resetToDefaults = asyncHandler(async (req, res) => {
  const defaults = {
    default_format: 'wav',
    default_speed: '1.0',
    default_temperature: '0.7',
    default_top_p: '0.8',
    default_repetition_penalty: '1.2',
    theme: 'dark',
    auto_start_engine: 'false',
    max_storage_gb: '50',
    fish_speech_host: 'localhost',
    fish_speech_port: '8080',
    auto_cleanup_days: '30',
  };

  for (const [key, value] of Object.entries(defaults)) {
    await db.query(
      `INSERT INTO settings (setting_key, setting_value) 
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value = ?`,
      [key, value, value]
    );
  }

  logger.info('Settings reset to defaults');

  res.json({
    success: true,
    message: 'Settings reset to defaults',
    data: defaults,
  });
});

module.exports = {
  getSettings,
  updateSettings,
  runCleanup,
  resetToDefaults,
};
