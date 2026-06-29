/**
 * TTS routes
 */

const express = require('express');
const router = express.Router();
const ttsController = require('../controllers/ttsController');
const { validateGeneration, validatePreview } = require('../middleware/validateRequest');

// POST /api/tts/generate - Generate speech
router.post('/generate', validateGeneration, ttsController.generateSpeech);

// POST /api/tts/preview - Generate preview
router.post('/preview', validatePreview, ttsController.generatePreview);

// POST /api/tts/merge-segments - Merge segments
router.post('/merge-segments', ttsController.mergeSegments);

// DELETE /api/tts/cancel/:jobId - Cancel generation
router.delete('/cancel/:jobId', ttsController.cancelGeneration);

// GET /api/tts/queue - Get queue status
router.get('/queue', ttsController.getQueueStatus);

module.exports = router;
