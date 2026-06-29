/**
 * Settings routes
 */

const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { validateSettings } = require('../middleware/validateRequest');

// GET /api/settings - Get all settings
router.get('/', settingsController.getSettings);

// PUT /api/settings - Update settings
router.put('/', validateSettings, settingsController.updateSettings);

// POST /api/settings/cleanup - Run cleanup
router.post('/cleanup', settingsController.runCleanup);

// POST /api/settings/reset - Reset to defaults
router.post('/reset', settingsController.resetToDefaults);

module.exports = router;
