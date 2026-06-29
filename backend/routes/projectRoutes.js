/**
 * Project routes
 */

const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const { validateProject, validateId } = require('../middleware/validateRequest');

// GET /api/projects - Get all projects
router.get('/', projectController.getAllProjects);

// GET /api/projects/:id - Get project by ID with segments
router.get('/:id', validateId, projectController.getProjectById);

// POST /api/projects - Create project
router.post('/', validateProject, projectController.createProject);

// PUT /api/projects/:id - Update project
router.put('/:id', validateId, projectController.updateProject);

// DELETE /api/projects/:id - Delete project
router.delete('/:id', validateId, projectController.deleteProject);

// POST /api/projects/:id/merge - Merge all segments
router.post('/:id/merge', validateId, projectController.mergeProject);

// GET /api/projects/:id/export - Export as ZIP
router.get('/:id/export', validateId, projectController.exportProject);

// PUT /api/projects/:id/reorder - Reorder segments
router.put('/:id/reorder', validateId, projectController.reorderSegments);

module.exports = router;
