/**
 * Voice controller
 * Handles voice profile CRUD operations
 */

const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const fishSpeechService = require('../services/fishSpeechService');
const storageService = require('../services/storageService');
const { asyncHandler, createError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

/**
 * Get all voices
 * GET /api/voices
 */
const getAllVoices = asyncHandler(async (req, res) => {
  const { search, language, favorites, presets } = req.query;
  
  let sql = 'SELECT * FROM voices WHERE 1=1';
  const params = [];

  if (search) {
    sql += ' AND (name LIKE ? OR description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  if (language) {
    sql += ' AND language = ?';
    params.push(language);
  }

  if (favorites === 'true') {
    sql += ' AND is_favorite = TRUE';
  }

  if (presets === 'true') {
    sql += ' AND is_preset = TRUE';
  } else if (presets === 'false') {
    sql += ' AND is_preset = FALSE';
  }

  sql += ' ORDER BY is_favorite DESC, name ASC';

  const voices = await db.query(sql, params);

  // Parse JSON settings
  const formattedVoices = voices.map(voice => ({
    ...voice,
    settings: voice.settings ? JSON.parse(voice.settings) : null,
    isFavorite: Boolean(voice.is_favorite),
    isPreset: Boolean(voice.is_preset),
    avatarColor: voice.avatar_color,
    referenceAudioPath: voice.reference_audio_path,
    createdAt: voice.created_at,
    updatedAt: voice.updated_at,
  }));

  res.json({
    success: true,
    data: formattedVoices,
  });
});

/**
 * Get voice by ID
 * GET /api/voices/:id
 */
const getVoiceById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  const voice = await db.queryOne('SELECT * FROM voices WHERE id = ?', [id]);
  
  if (!voice) {
    throw createError.voiceNotFound(id);
  }

  res.json({
    success: true,
    data: {
      ...voice,
      settings: voice.settings ? JSON.parse(voice.settings) : null,
      isFavorite: Boolean(voice.is_favorite),
      isPreset: Boolean(voice.is_preset),
      avatarColor: voice.avatar_color,
      referenceAudioPath: voice.reference_audio_path,
      createdAt: voice.created_at,
      updatedAt: voice.updated_at,
    },
  });
});

/**
 * Create new voice
 * POST /api/voices
 */
const createVoice = asyncHandler(async (req, res) => {
  const { name, description, language, avatarColor } = req.body;
  const file = req.file;

  // Determine reference audio path
  let referenceAudioPath = null;
  if (file) {
    referenceAudioPath = path.join('voices', file.filename);
  }

  const voiceId = await db.insert(
    `INSERT INTO voices (name, description, language, reference_audio_path, avatar_color, is_preset, is_favorite)
     VALUES (?, ?, ?, ?, ?, FALSE, FALSE)`,
    [
      name,
      description || null,
      language || 'en',
      referenceAudioPath,
      avatarColor || '#6366f1',
    ]
  );

  const voice = await db.queryOne('SELECT * FROM voices WHERE id = ?', [voiceId]);

  logger.info(`Voice created: ${name} (ID: ${voiceId})`);

  res.status(201).json({
    success: true,
    data: {
      ...voice,
      settings: null,
      isFavorite: false,
      isPreset: false,
      avatarColor: voice.avatar_color,
      referenceAudioPath: voice.reference_audio_path,
      createdAt: voice.created_at,
      updatedAt: voice.updated_at,
    },
  });
});

/**
 * Create voice from recording
 * POST /api/voices/record
 */
const recordVoice = asyncHandler(async (req, res) => {
  const { name, description, language } = req.body;
  const recording = req.file;

  if (!recording) {
    throw createError.badRequest('Recording is required');
  }

  // Save recording to file
  const filename = `voice_${uuidv4()}.wav`;
  const filePath = storageService.getPath('VOICES', filename);
  
  await fs.writeFile(filePath, recording.buffer);

  const referenceAudioPath = path.join('voices', filename);

  const voiceId = await db.insert(
    `INSERT INTO voices (name, description, language, reference_audio_path, avatar_color, is_preset, is_favorite)
     VALUES (?, ?, ?, ?, ?, FALSE, FALSE)`,
    [
      name,
      description || null,
      language || 'en',
      referenceAudioPath,
      '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'),
    ]
  );

  const voice = await db.queryOne('SELECT * FROM voices WHERE id = ?', [voiceId]);

  logger.info(`Voice created from recording: ${name} (ID: ${voiceId})`);

  res.status(201).json({
    success: true,
    data: {
      ...voice,
      settings: null,
      isFavorite: false,
      isPreset: false,
      avatarColor: voice.avatar_color,
      referenceAudioPath: voice.reference_audio_path,
      createdAt: voice.created_at,
      updatedAt: voice.updated_at,
    },
  });
});

/**
 * Test voice
 * POST /api/voices/:id/test
 */
const testVoice = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { text } = req.body;

  // Get voice
  const voice = await db.queryOne('SELECT * FROM voices WHERE id = ?', [id]);
  
  if (!voice) {
    throw createError.voiceNotFound(id);
  }

  // Get reference audio path
  let referenceAudioPath = null;
  if (voice.reference_audio_path) {
    referenceAudioPath = storageService.getFullPath(voice.reference_audio_path);
  }

  // Generate preview
  const audioBuffer = await fishSpeechService.generatePreview({
    text: text || 'Hello, this is a test of my voice.',
    referenceAudioPath,
    speed: 1.0,
    temperature: 0.7,
    topP: 0.8,
  });

  // Return audio as buffer
  res.set({
    'Content-Type': 'audio/wav',
    'Content-Length': audioBuffer.length,
  });
  
  res.send(audioBuffer);
});

/**
 * Update voice
 * PUT /api/voices/:id
 */
const updateVoice = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, description, language, isFavorite, avatarColor } = req.body;

  // Check if voice exists
  const existing = await db.queryOne('SELECT * FROM voices WHERE id = ?', [id]);
  
  if (!existing) {
    throw createError.voiceNotFound(id);
  }

  // Cannot modify preset voices (except favorites)
  if (existing.is_preset && (name || description || language)) {
    throw createError.badRequest('Cannot modify preset voice properties');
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

  if (language !== undefined) {
    updates.push('language = ?');
    params.push(language);
  }

  if (isFavorite !== undefined) {
    updates.push('is_favorite = ?');
    params.push(isFavorite);
  }

  if (avatarColor !== undefined) {
    updates.push('avatar_color = ?');
    params.push(avatarColor);
  }

  if (updates.length === 0) {
    throw createError.badRequest('No fields to update');
  }

  params.push(id);
  
  await db.update(
    `UPDATE voices SET ${updates.join(', ')} WHERE id = ?`,
    params
  );

  const voice = await db.queryOne('SELECT * FROM voices WHERE id = ?', [id]);

  logger.info(`Voice updated: ${voice.name} (ID: ${id})`);

  res.json({
    success: true,
    data: {
      ...voice,
      settings: voice.settings ? JSON.parse(voice.settings) : null,
      isFavorite: Boolean(voice.is_favorite),
      isPreset: Boolean(voice.is_preset),
      avatarColor: voice.avatar_color,
      referenceAudioPath: voice.reference_audio_path,
      createdAt: voice.created_at,
      updatedAt: voice.updated_at,
    },
  });
});

/**
 * Delete voice
 * DELETE /api/voices/:id
 */
const deleteVoice = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if voice exists
  const voice = await db.queryOne('SELECT * FROM voices WHERE id = ?', [id]);
  
  if (!voice) {
    throw createError.voiceNotFound(id);
  }

  // Cannot delete preset voices
  if (voice.is_preset) {
    throw createError.badRequest('Cannot delete preset voice');
  }

  // Delete reference audio file
  if (voice.reference_audio_path) {
    await storageService.deleteAudioFile(voice.reference_audio_path);
  }

  // Update generations to remove voice reference
  await db.update('UPDATE generations SET voice_id = NULL WHERE voice_id = ?', [id]);

  // Delete voice
  await db.remove('DELETE FROM voices WHERE id = ?', [id]);

  logger.info(`Voice deleted: ${voice.name} (ID: ${id})`);

  res.json({
    success: true,
    message: 'Voice deleted successfully',
  });
});

/**
 * Get Fish Speech presets
 * GET /api/voices/presets
 */
const getPresets = asyncHandler(async (req, res) => {
  const presets = await fishSpeechService.getPresets();
  
  res.json({
    success: true,
    data: presets,
  });
});

module.exports = {
  getAllVoices,
  getVoiceById,
  createVoice,
  recordVoice,
  testVoice,
  updateVoice,
  deleteVoice,
  getPresets,
};
