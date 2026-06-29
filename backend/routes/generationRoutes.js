/**
 * Generation routes
 */

const express = require('express');
const router = express.Router();
const generationController = require('../controllers/generationController');
const { validateId, validatePagination } = require('../middleware/validateRequest');

// GET /api/generations - Get all generations with filters
router.get('/', validatePagination, generationController.getAllGenerations);

// GET /api/generations/stats - Get statistics
router.get('/stats', generationController.getStats);

// GET /api/generations/:id/download - Download audio
router.get('/:id/download', validateId, generationController.downloadGeneration);

// DELETE /api/generations/:id - Delete generation
router.delete('/:id', validateId, generationController.deleteGeneration);

// POST /api/generations/bulk-delete - Bulk delete
router.post('/bulk-delete', generationController.bulkDelete);

module.exports = router;
