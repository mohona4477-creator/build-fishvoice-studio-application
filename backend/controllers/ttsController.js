/**
 * TTS controller
 * Handles text-to-speech generation
 */

const path = require('path');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const fishSpeechService = require('../services/fishSpeechService');
const audioService = require('../services/audioService');
const queueService = require('../services/queueService');
const storageService = require('../services/storageService');
const progressHandler = require('../websocket/progressHandler');
const { asyncHandler, createError } = require('../middleware/errorHandler');
const { GENERATION_STATUS, DEFAULT_TTS_SETTINGS } = require('../config/constants');
const logger = require('../utils/logger');

/**
 * Generate speech
 * POST /api/tts/generate
 */
const generateSpeech = asyncHandler(async (req, res) => {
  const {
    text,
    voiceId,
    projectId,
    title,
    speed = DEFAULT_TTS_SETTINGS.speed,
    temperature = DEFAULT_TTS_SETTINGS.temperature,
    topP = DEFAULT_TTS_SETTINGS.topP,
    repetitionPenalty = DEFAULT_TTS_SETTINGS.repetitionPenalty,
    format = DEFAULT_TTS_SETTINGS.format,
    segmentOrder = 0,
  } = req.body;

  // Check if engine is running
  const engineStatus = await fishSpeechService.getStatus();
  if (!engineStatus.running) {
    throw createError.engineOffline();
  }

  // Get voice reference audio if voiceId provided
  let referenceAudioPath = null;
  if (voiceId) {
    const voice = await db.queryOne('SELECT reference_audio_path FROM voices WHERE id = ?', [voiceId]);
    if (voice && voice.reference_audio_path) {
      referenceAudioPath = storageService.getFullPath(voice.reference_audio_path);
    }
  }

  // Generate unique filename
  const filename = `gen_${uuidv4()}.${format}`;
  const outputDir = projectId ? 'audio/projects' : 'audio/standalone';
  const outputPath = storageService.getPath(projectId ? 'PROJECTS' : 'STANDALONE', filename);
  const relativePath = path.join(outputDir, filename);

  // Create generation record
  const generationId = await db.insert(
    `INSERT INTO generations 
     (project_id, voice_id, title, input_text, output_file_path, output_format, segment_order, speed, temperature, top_p, repetition_penalty, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      projectId || null,
      voiceId || null,
      title || 'Untitled',
      text,
      relativePath,
      format,
      segmentOrder,
      speed,
      temperature,
      topP,
      repetitionPenalty,
      GENERATION_STATUS.PENDING,
    ]
  );

  // Add to processing queue
  const jobId = await queueService.addJob({
    generationId,
    priority: 5,
    data: {
      params: {
        generationId,
        text,
        referenceAudioPath,
        speed,
        temperature,
        topP,
        outputPath,
        format,
      },
      processor: processGeneration,
    },
  });

  logger.info(`Generation queued: ${generationId} (Job: ${jobId})`);

  res.status(202).json({
    success: true,
    data: {
      generationId,
      jobId,
      message: 'Generation queued',
      queuePosition: queueService.getStatus().queueLength,
    },
  });
});

/**
 * Process generation job
 */
async function processGeneration(params, updateProgress) {
  const {
    generationId,
    text,
    referenceAudioPath,
    speed,
    temperature,
    topP,
    outputPath,
    format,
  } = params;

  const startTime = Date.now();

  try {
    updateProgress(10, 'Initializing...');

    // Generate speech
    updateProgress(30, 'Generating speech...');
    
    const result = await fishSpeechService.generateSpeech({
      text,
      referenceAudioPath,
      speed,
      temperature,
      topP,
      outputPath,
      format,
    });

    updateProgress(70, 'Processing audio...');

    // Get audio duration
    const duration = await audioService.getAudioDuration(outputPath);
    const fileStats = await require('fs').promises.stat(outputPath);

    updateProgress(90, 'Finalizing...');

    // Update generation record
    const processingTime = (Date.now() - startTime) / 1000;
    
    await db.update(
      `UPDATE generations 
       SET status = ?, duration_seconds = ?, file_size_bytes = ?, processing_time_seconds = ?
       WHERE id = ?`,
      [GENERATION_STATUS.COMPLETED, duration, fileStats.size, processingTime, generationId]
    );

    updateProgress(100, 'Complete!');

    logger.info(`Generation completed: ${generationId} (${processingTime.toFixed(2)}s)`);

    return {
      generationId,
      outputPath: result.outputPath,
      duration,
      fileSize: fileStats.size,
      processingTime,
    };

  } catch (error) {
    logger.error(`Generation failed: ${generationId}`, error.message);

    await db.update(
      `UPDATE generations SET status = ?, error_message = ? WHERE id = ?`,
      [GENERATION_STATUS.FAILED, error.message, generationId]
    );

    throw error;
  }
}

/**
 * Generate preview (no saving)
 * POST /api/tts/preview
 */
const generatePreview = asyncHandler(async (req, res) => {
  const { text, voiceId, speed, temperature, topP } = req.body;

  // Check if engine is running
  const engineStatus = await fishSpeechService.getStatus();
  if (!engineStatus.running) {
    throw createError.engineOffline();
  }

  // Get voice reference audio if voiceId provided
  let referenceAudioPath = null;
  if (voiceId) {
    const voice = await db.queryOne('SELECT reference_audio_path FROM voices WHERE id = ?', [voiceId]);
    if (voice && voice.reference_audio_path) {
      referenceAudioPath = storageService.getFullPath(voice.reference_audio_path);
    }
  }

  logger.info(`Generating preview for: "${text.substring(0, 30)}..."`);

  // Generate preview
  const audioBuffer = await fishSpeechService.generatePreview({
    text,
    referenceAudioPath,
    speed: speed || 1.0,
    temperature: temperature || 0.7,
    topP: topP || 0.8,
  });

  // Return audio as buffer
  res.set({
    'Content-Type': 'audio/wav',
    'Content-Length': audioBuffer.length,
    'Cache-Control': 'no-cache',
  });
  
  res.send(audioBuffer);
});

/**
 * Merge multiple segments
 * POST /api/tts/merge-segments
 */
const mergeSegments = asyncHandler(async (req, res) => {
  const { generationIds, outputFormat = 'wav' } = req.body;

  if (!generationIds || generationIds.length < 2) {
    throw createError.badRequest('At least 2 generation IDs required');
  }

  // Get generation file paths
  const generations = await db.query(
    `SELECT id, output_file_path FROM generations 
     WHERE id IN (${generationIds.map(() => '?').join(',')}) AND status = ?`,
    [...generationIds, GENERATION_STATUS.COMPLETED]
  );

  if (generations.length !== generationIds.length) {
    throw createError.badRequest('Some generations not found or not completed');
  }

  // Order by input order
  const orderedPaths = generationIds.map(id => {
    const gen = generations.find(g => g.id === id);
    return storageService.getFullPath(gen.output_file_path);
  });

  // Generate output path
  const filename = `merged_${uuidv4()}.${outputFormat}`;
  const outputPath = storageService.getPath('EXPORTS', filename);

  // Merge audio files
  await audioService.mergeAudioFiles(orderedPaths, outputPath);

  // Get merged file info
  const duration = await audioService.getAudioDuration(outputPath);
  const fileStats = await require('fs').promises.stat(outputPath);

  logger.info(`Merged ${generationIds.length} segments to ${filename}`);

  res.json({
    success: true,
    data: {
      filename,
      path: `/audio/exports/${filename}`,
      duration,
      fileSize: fileStats.size,
    },
  });
});

/**
 * Cancel generation
 * DELETE /api/tts/cancel/:jobId
 */
const cancelGeneration = asyncHandler(async (req, res) => {
  const { jobId } = req.params;

  const cancelled = await queueService.cancelJob(jobId);

  if (cancelled) {
    res.json({
      success: true,
      message: 'Generation cancelled',
    });
  } else {
    res.status(400).json({
      success: false,
      error: 'Cannot cancel job - not found or already processing',
    });
  }
});

/**
 * Get queue status
 * GET /api/tts/queue
 */
const getQueueStatus = asyncHandler(async (req, res) => {
  const status = queueService.getStatus();
  
  res.json({
    success: true,
    data: status,
  });
});

module.exports = {
  generateSpeech,
  generatePreview,
  mergeSegments,
  cancelGeneration,
  getQueueStatus,
};
