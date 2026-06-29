/**
 * Project controller
 * Handles project CRUD and segment management
 */

const path = require('path');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const audioService = require('../services/audioService');
const storageService = require('../services/storageService');
const { asyncHandler, createError } = require('../middleware/errorHandler');
const { GENERATION_STATUS, PROJECT_STATUS } = require('../config/constants');
const logger = require('../utils/logger');

/**
 * Get all projects
 * GET /api/projects
 */
const getAllProjects = asyncHandler(async (req, res) => {
  const { search, status } = req.query;

  let sql = `
    SELECT 
      p.*,
      COUNT(g.id) as segment_count,
      COALESCE(SUM(g.duration_seconds), 0) as total_duration
    FROM projects p
    LEFT JOIN generations g ON g.project_id = p.id AND g.status = 'completed'
    WHERE 1=1
  `;
  const params = [];

  if (search) {
    sql += ' AND (p.name LIKE ? OR p.description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  if (status && Object.values(PROJECT_STATUS).includes(status)) {
    sql += ' AND p.status = ?';
    params.push(status);
  }

  sql += ' GROUP BY p.id ORDER BY p.updated_at DESC';

  const projects = await db.query(sql, params);

  const formattedProjects = projects.map(project => ({
    id: project.id,
    name: project.name,
    description: project.description,
    youtubeUrl: project.youtube_url,
    defaultVoiceId: project.default_voice_id,
    status: project.status,
    segmentCount: project.segment_count,
    totalDuration: project.total_duration,
    createdAt: project.created_at,
    updatedAt: project.updated_at,
  }));

  res.json({
    success: true,
    data: formattedProjects,
  });
});

/**
 * Get project by ID with segments
 * GET /api/projects/:id
 */
const getProjectById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const project = await db.queryOne('SELECT * FROM projects WHERE id = ?', [id]);
  
  if (!project) {
    throw createError.projectNotFound(id);
  }

  // Get segments
  const segments = await db.query(
    `SELECT g.*, v.name as voice_name, v.avatar_color as voice_color
     FROM generations g
     LEFT JOIN voices v ON v.id = g.voice_id
     WHERE g.project_id = ?
     ORDER BY g.segment_order ASC`,
    [id]
  );

  const formattedSegments = segments.map(seg => ({
    id: seg.id,
    title: seg.title,
    inputText: seg.input_text,
    voiceId: seg.voice_id,
    voiceName: seg.voice_name,
    voiceColor: seg.voice_color,
    outputFilePath: seg.output_file_path,
    outputFormat: seg.output_format,
    durationSeconds: seg.duration_seconds,
    fileSizeBytes: seg.file_size_bytes,
    segmentOrder: seg.segment_order,
    status: seg.status,
    createdAt: seg.created_at,
  }));

  res.json({
    success: true,
    data: {
      id: project.id,
      name: project.name,
      description: project.description,
      youtubeUrl: project.youtube_url,
      defaultVoiceId: project.default_voice_id,
      status: project.status,
      segments: formattedSegments,
      segmentCount: segments.length,
      totalDuration: segments.reduce((sum, s) => sum + (s.duration_seconds || 0), 0),
      createdAt: project.created_at,
      updatedAt: project.updated_at,
    },
  });
});

/**
 * Create project
 * POST /api/projects
 */
const createProject = asyncHandler(async (req, res) => {
  const { name, description, youtubeUrl, defaultVoiceId } = req.body;

  const projectId = await db.insert(
    `INSERT INTO projects (name, description, youtube_url, default_voice_id, status)
     VALUES (?, ?, ?, ?, ?)`,
    [
      name,
      description || null,
      youtubeUrl || null,
      defaultVoiceId || null,
      PROJECT_STATUS.DRAFT,
    ]
  );

  const project = await db.queryOne('SELECT * FROM projects WHERE id = ?', [projectId]);

  logger.info(`Project created: ${name} (ID: ${projectId})`);

  res.status(201).json({
    success: true,
    data: {
      id: project.id,
      name: project.name,
      description: project.description,
      youtubeUrl: project.youtube_url,
      defaultVoiceId: project.default_voice_id,
      status: project.status,
      segmentCount: 0,
      totalDuration: 0,
      createdAt: project.created_at,
      updatedAt: project.updated_at,
    },
  });
});

/**
 * Update project
 * PUT /api/projects/:id
 */
const updateProject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, description, youtubeUrl, defaultVoiceId, status } = req.body;

  // Check if project exists
  const existing = await db.queryOne('SELECT id FROM projects WHERE id = ?', [id]);
  
  if (!existing) {
    throw createError.projectNotFound(id);
  }

  const updates = [];
  const params = [];

  if (name !== undefined) {
    updates.push('name = ?');
    params.push(name);
  }

  if (description !== undefined) {
    updates.push('description = ?');
    params.push(description);
  }

  if (youtubeUrl !== undefined) {
    updates.push('youtube_url = ?');
    params.push(youtubeUrl);
  }

  if (defaultVoiceId !== undefined) {
    updates.push('default_voice_id = ?');
    params.push(defaultVoiceId);
  }

  if (status !== undefined && Object.values(PROJECT_STATUS).includes(status)) {
    updates.push('status = ?');
    params.push(status);
  }

  if (updates.length === 0) {
    throw createError.badRequest('No fields to update');
  }

  params.push(id);
  
  await db.update(
    `UPDATE projects SET ${updates.join(', ')} WHERE id = ?`,
    params
  );

  const project = await db.queryOne('SELECT * FROM projects WHERE id = ?', [id]);

  logger.info(`Project updated: ${project.name} (ID: ${id})`);

  res.json({
    success: true,
    data: {
      id: project.id,
      name: project.name,
      description: project.description,
      youtubeUrl: project.youtube_url,
      defaultVoiceId: project.default_voice_id,
      status: project.status,
      createdAt: project.created_at,
      updatedAt: project.updated_at,
    },
  });
});

/**
 * Delete project
 * DELETE /api/projects/:id
 */
const deleteProject = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if project exists
  const project = await db.queryOne('SELECT * FROM projects WHERE id = ?', [id]);
  
  if (!project) {
    throw createError.projectNotFound(id);
  }

  // Get all generation files
  const generations = await db.query(
    'SELECT output_file_path FROM generations WHERE project_id = ?',
    [id]
  );

  // Delete generation files
  for (const gen of generations) {
    if (gen.output_file_path) {
      await storageService.deleteAudioFile(gen.output_file_path);
    }
  }

  // Delete generations and queue entries
  await db.remove('DELETE FROM generation_queue WHERE generation_id IN (SELECT id FROM generations WHERE project_id = ?)', [id]);
  await db.remove('DELETE FROM generations WHERE project_id = ?', [id]);

  // Delete project
  await db.remove('DELETE FROM projects WHERE id = ?', [id]);

  logger.info(`Project deleted: ${project.name} (ID: ${id})`);

  res.json({
    success: true,
    message: 'Project deleted successfully',
  });
});

/**
 * Merge all project segments
 * POST /api/projects/:id/merge
 */
const mergeProject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { outputFormat = 'wav' } = req.body;

  // Check if project exists
  const project = await db.queryOne('SELECT * FROM projects WHERE id = ?', [id]);
  
  if (!project) {
    throw createError.projectNotFound(id);
  }

  // Get completed segments ordered
  const segments = await db.query(
    `SELECT output_file_path FROM generations 
     WHERE project_id = ? AND status = ?
     ORDER BY segment_order ASC`,
    [id, GENERATION_STATUS.COMPLETED]
  );

  if (segments.length === 0) {
    throw createError.badRequest('No completed segments to merge');
  }

  // Get full paths
  const inputPaths = segments.map(s => storageService.getFullPath(s.output_file_path));

  // Generate output path
  const filename = `${project.name.replace(/[^a-z0-9]/gi, '_')}_merged_${uuidv4()}.${outputFormat}`;
  const outputPath = storageService.getPath('EXPORTS', filename);

  // Merge audio files
  await audioService.mergeAudioFiles(inputPaths, outputPath);

  // Get merged file info
  const duration = await audioService.getAudioDuration(outputPath);
  const fileStats = await require('fs').promises.stat(outputPath);

  logger.info(`Project merged: ${project.name} (${segments.length} segments)`);

  res.json({
    success: true,
    data: {
      filename,
      downloadUrl: `/audio/exports/${filename}`,
      duration,
      fileSize: fileStats.size,
      segmentCount: segments.length,
    },
  });
});

/**
 * Export project as ZIP
 * GET /api/projects/:id/export
 */
const exportProject = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if project exists
  const project = await db.queryOne('SELECT * FROM projects WHERE id = ?', [id]);
  
  if (!project) {
    throw createError.projectNotFound(id);
  }

  // Get all completed segments
  const segments = await db.query(
    `SELECT g.*, v.name as voice_name
     FROM generations g
     LEFT JOIN voices v ON v.id = g.voice_id
     WHERE g.project_id = ? AND g.status = ?
     ORDER BY g.segment_order ASC`,
    [id, GENERATION_STATUS.COMPLETED]
  );

  if (segments.length === 0) {
    throw createError.badRequest('No completed segments to export');
  }

  // Prepare file paths
  const filePaths = segments
    .filter(s => s.output_file_path)
    .map(s => storageService.getFullPath(s.output_file_path));

  // Prepare metadata
  const metadata = {
    project: {
      id: project.id,
      name: project.name,
      description: project.description,
      youtubeUrl: project.youtube_url,
      exportedAt: new Date().toISOString(),
    },
    segments: segments.map((s, index) => ({
      order: index + 1,
      title: s.title,
      text: s.input_text,
      voice: s.voice_name,
      duration: s.duration_seconds,
      filename: path.basename(s.output_file_path),
    })),
  };

  // Generate ZIP
  const zipFilename = `${project.name.replace(/[^a-z0-9]/gi, '_')}_export.zip`;
  const zipPath = storageService.getPath('EXPORTS', zipFilename);
  
  await storageService.createZip(filePaths, zipPath, metadata);

  // Stream ZIP file
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${zipFilename}"`);
  
  const fileStream = require('fs').createReadStream(zipPath);
  fileStream.pipe(res);

  // Clean up ZIP after sending (optional, or use cleanup job)
  fileStream.on('end', () => {
    require('fs').promises.unlink(zipPath).catch(() => {});
  });
});

/**
 * Reorder segments
 * PUT /api/projects/:id/reorder
 */
const reorderSegments = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { segmentIds } = req.body;

  if (!segmentIds || !Array.isArray(segmentIds)) {
    throw createError.badRequest('segmentIds array is required');
  }

  // Check if project exists
  const project = await db.queryOne('SELECT id FROM projects WHERE id = ?', [id]);
  
  if (!project) {
    throw createError.projectNotFound(id);
  }

  // Update segment orders
  await db.transaction(async (connection) => {
    for (let i = 0; i < segmentIds.length; i++) {
      await connection.execute(
        'UPDATE generations SET segment_order = ? WHERE id = ? AND project_id = ?',
        [i, segmentIds[i], id]
      );
    }
  });

  logger.info(`Project segments reordered: ${id}`);

  res.json({
    success: true,
    message: 'Segments reordered successfully',
  });
});

module.exports = {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  mergeProject,
  exportProject,
  reorderSegments,
};
