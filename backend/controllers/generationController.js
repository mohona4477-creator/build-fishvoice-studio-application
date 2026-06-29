/**
 * Generation controller
 * Handles generation history and management
 */

const path = require('path');
const fs = require('fs');
const db = require('../config/db');
const storageService = require('../services/storageService');
const { asyncHandler, createError } = require('../middleware/errorHandler');
const { GENERATION_STATUS, DEFAULT_PAGE_SIZE } = require('../config/constants');
const logger = require('../utils/logger');

/**
 * Get all generations with pagination and filters
 * GET /api/generations
 */
const getAllGenerations = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = DEFAULT_PAGE_SIZE,
    projectId,
    voiceId,
    status,
    format,
    search,
    sortBy = 'created_at',
    sortOrder = 'desc',
  } = req.query;

  const offset = (parseInt(page) - 1) * parseInt(limit);
  const params = [];

  let countSql = 'SELECT COUNT(*) as total FROM generations WHERE 1=1';
  let sql = `
    SELECT g.*, v.name as voice_name, v.avatar_color as voice_color, p.name as project_name
    FROM generations g
    LEFT JOIN voices v ON v.id = g.voice_id
    LEFT JOIN projects p ON p.id = g.project_id
    WHERE 1=1
  `;

  // Build filters
  let filterSql = '';

  if (projectId) {
    filterSql += ' AND g.project_id = ?';
    params.push(projectId);
  }

  if (voiceId) {
    filterSql += ' AND g.voice_id = ?';
    params.push(voiceId);
  }

  if (status && Object.values(GENERATION_STATUS).includes(status)) {
    filterSql += ' AND g.status = ?';
    params.push(status);
  }

  if (format) {
    filterSql += ' AND g.output_format = ?';
    params.push(format);
  }

  if (search) {
    filterSql += ' AND (g.title LIKE ? OR g.input_text LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  // Get total count
  const countResult = await db.queryOne(countSql + filterSql, params);
  const total = countResult.total;

  // Build sort
  const validSortFields = ['created_at', 'duration_seconds', 'file_size_bytes', 'title'];
  const sortField = validSortFields.includes(sortBy) ? sortBy : 'created_at';
  const order = sortOrder.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  sql += filterSql;
  sql += ` ORDER BY g.${sortField} ${order}`;
  sql += ' LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);

  const generations = await db.query(sql, params);

  const formattedGenerations = generations.map(gen => ({
    id: gen.id,
    projectId: gen.project_id,
    projectName: gen.project_name,
    voiceId: gen.voice_id,
    voiceName: gen.voice_name,
    voiceColor: gen.voice_color,
    title: gen.title,
    inputText: gen.input_text,
    outputFilePath: gen.output_file_path,
    outputFormat: gen.output_format,
    durationSeconds: gen.duration_seconds,
    fileSizeBytes: gen.file_size_bytes,
    segmentOrder: gen.segment_order,
    speed: gen.speed,
    temperature: gen.temperature,
    topP: gen.top_p,
    repetitionPenalty: gen.repetition_penalty,
    status: gen.status,
    errorMessage: gen.error_message,
    processingTimeSeconds: gen.processing_time_seconds,
    createdAt: gen.created_at,
    updatedAt: gen.updated_at,
  }));

  const totalPages = Math.ceil(total / parseInt(limit));

  res.json({
    success: true,
    data: formattedGenerations,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      totalPages,
    },
  });
});

/**
 * Get generation statistics
 * GET /api/generations/stats
 */
const getStats = asyncHandler(async (req, res) => {
  // Total counts
  const totals = await db.queryOne(`
    SELECT 
      COUNT(*) as total_generations,
      COALESCE(SUM(duration_seconds), 0) as total_duration,
      COALESCE(SUM(file_size_bytes), 0) as total_size
    FROM generations
    WHERE status = ?
  `, [GENERATION_STATUS.COMPLETED]);

  // Voice count
  const voiceCount = await db.queryOne('SELECT COUNT(*) as count FROM voices');

  // Generations by day (last 30 days)
  const byDay = await db.query(`
    SELECT DATE(created_at) as date, COUNT(*) as count
    FROM generations
    WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
    GROUP BY DATE(created_at)
    ORDER BY date ASC
  `);

  // Top voices
  const topVoices = await db.query(`
    SELECT v.id as voice_id, v.name, COUNT(g.id) as count
    FROM voices v
    LEFT JOIN generations g ON g.voice_id = v.id AND g.status = ?
    GROUP BY v.id
    ORDER BY count DESC
    LIMIT 5
  `, [GENERATION_STATUS.COMPLETED]);

  // Storage stats
  const storageStats = await storageService.getStorageStats();

  res.json({
    success: true,
    data: {
      totalGenerations: totals.total_generations,
      totalDurationSeconds: totals.total_duration,
      totalVoices: voiceCount.count,
      storageUsedBytes: storageStats.total,
      storageMaxBytes: storageStats.maxBytes,
      generationsByDay: byDay.map(d => ({
        date: d.date,
        count: d.count,
      })),
      topVoices: topVoices.map(v => ({
        voiceId: v.voice_id,
        name: v.name,
        count: v.count,
      })),
    },
  });
});

/**
 * Download generation audio
 * GET /api/generations/:id/download
 */
const downloadGeneration = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const generation = await db.queryOne(
    'SELECT * FROM generations WHERE id = ?',
    [id]
  );

  if (!generation) {
    throw createError.generationNotFound(id);
  }

  if (generation.status !== GENERATION_STATUS.COMPLETED || !generation.output_file_path) {
    throw createError.badRequest('Generation is not available for download');
  }

  const filePath = storageService.getFullPath(generation.output_file_path);

  if (!fs.existsSync(filePath)) {
    throw createError.notFound('Audio file not found');
  }

  // Set content type based on format
  const contentTypes = {
    wav: 'audio/wav',
    mp3: 'audio/mpeg',
    flac: 'audio/flac',
  };

  const filename = `${generation.title || 'audio'}.${generation.output_format}`;

  res.setHeader('Content-Type', contentTypes[generation.output_format] || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', generation.file_size_bytes);

  const fileStream = fs.createReadStream(filePath);
  fileStream.pipe(res);
});

/**
 * Delete generation
 * DELETE /api/generations/:id
 */
const deleteGeneration = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const generation = await db.queryOne('SELECT * FROM generations WHERE id = ?', [id]);

  if (!generation) {
    throw createError.generationNotFound(id);
  }

  // Delete audio file
  if (generation.output_file_path) {
    await storageService.deleteAudioFile(generation.output_file_path);
  }

  // Delete queue entry if exists
  await db.remove('DELETE FROM generation_queue WHERE generation_id = ?', [id]);

  // Delete generation
  await db.remove('DELETE FROM generations WHERE id = ?', [id]);

  logger.info(`Generation deleted: ${id}`);

  res.json({
    success: true,
    message: 'Generation deleted successfully',
  });
});

/**
 * Bulk delete generations
 * POST /api/generations/bulk-delete
 */
const bulkDelete = asyncHandler(async (req, res) => {
  const { ids } = req.body;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    throw createError.badRequest('ids array is required');
  }

  // Get generations
  const generations = await db.query(
    `SELECT id, output_file_path FROM generations WHERE id IN (${ids.map(() => '?').join(',')})`,
    ids
  );

  // Delete files
  for (const gen of generations) {
    if (gen.output_file_path) {
      await storageService.deleteAudioFile(gen.output_file_path);
    }
  }

  // Delete queue entries
  await db.remove(
    `DELETE FROM generation_queue WHERE generation_id IN (${ids.map(() => '?').join(',')})`,
    ids
  );

  // Delete generations
  const deleted = await db.remove(
    `DELETE FROM generations WHERE id IN (${ids.map(() => '?').join(',')})`,
    ids
  );

  logger.info(`Bulk deleted ${deleted} generations`);

  res.json({
    success: true,
    message: `${deleted} generations deleted`,
    deletedCount: deleted,
  });
});

module.exports = {
  getAllGenerations,
  getStats,
  downloadGeneration,
  deleteGeneration,
  bulkDelete,
};
