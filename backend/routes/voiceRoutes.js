/**
 * Voice routes
 */

const express = require('express');
const router = express.Router();
const voiceController = require('../controllers/voiceController');
const { validateVoice, validateId } = require('../middleware/validateRequest');
const { voiceUpload, recordingUpload } = require('../middleware/uploadMiddleware');

// GET /api/voices - Get all voices
router.get('/', voiceController.getAllVoices);

// GET /api/voices/presets - Get Fish Speech presets
router.get('/presets', voiceController.getPresets);

// GET /api/voices/:id - Get voice by ID
router.get('/:id', validateId, voiceController.getVoiceById);

// POST /api/voices - Create voice with file upload
router.post('/', voiceUpload, validateVoice, voiceController.createVoice);

// POST /api/voices/record - Create voice from recording
router.post('/record', recordingUpload, validateVoice, voiceController.recordVoice);

// POST /api/voices/:id/test - Test voice
router.post('/:id/test', validateId, voiceController.testVoice);

// PUT /api/voices/:id - Update voice
router.put('/:id', validateId, voiceController.updateVoice);

// DELETE /api/voices/:id - Delete voice
router.delete('/:id', validateId, voiceController.deleteVoice);

module.exports = router;
