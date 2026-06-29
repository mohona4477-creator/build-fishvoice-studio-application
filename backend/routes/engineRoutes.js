/**
 * Engine routes
 */

const express = require('express');
const router = express.Router();
const engineController = require('../controllers/engineController');

// GET /api/engine/status - Get engine status
router.get('/status', engineController.getStatus);

// POST /api/engine/start - Start engine
router.post('/start', engineController.startEngine);

// POST /api/engine/stop - Stop engine
router.post('/stop', engineController.stopEngine);

// GET /api/engine/logs - Get engine logs
router.get('/logs', engineController.getLogs);

// GET /api/engine/test - Test connection
router.get('/test', engineController.testConnection);

module.exports = router;
