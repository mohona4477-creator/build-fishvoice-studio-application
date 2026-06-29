/**
 * Generation queue service
 * Manages sequential processing of TTS generation jobs
 */

const EventEmitter = require('events');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');
const db = require('../config/db');
const { QUEUE_STATUS, GENERATION_STATUS, WS_EVENTS } = require('../config/constants');

class QueueService extends EventEmitter {
  constructor() {
    super();
    this.queue = [];
    this.currentJob = null;
    this.isProcessing = false;
    this.maxConcurrent = 1; // Sequential processing
  }

  /**
   * Add a job to the queue
   * @param {Object} job - Job details
   * @returns {string} Job ID
   */
  async addJob(job) {
    const jobId = uuidv4();
    
    const queueItem = {
      id: jobId,
      generationId: job.generationId,
      priority: job.priority || 5,
      status: QUEUE_STATUS.QUEUED,
      data: job.data,
      createdAt: new Date(),
      startedAt: null,
      completedAt: null,
    };

    // Add to database queue
    try {
      await db.insert(
        `INSERT INTO generation_queue (generation_id, priority, status) VALUES (?, ?, ?)`,
        [job.generationId, queueItem.priority, QUEUE_STATUS.QUEUED]
      );
    } catch (error) {
      logger.error('Error adding job to database queue:', error.message);
    }

    // Add to in-memory queue (sorted by priority)
    this.queue.push(queueItem);
    this.queue.sort((a, b) => a.priority - b.priority);

    logger.info(`Job ${jobId} added to queue (position: ${this.queue.length})`);
    
    this.emit(WS_EVENTS.QUEUE_UPDATE, {
      action: 'added',
      jobId,
      queueLength: this.queue.length,
    });

    // Start processing if not already
    this.processNext();

    return jobId;
  }

  /**
   * Process the next job in queue
   */
  async processNext() {
    if (this.isProcessing || this.queue.length === 0) {
      return;
    }

    this.isProcessing = true;
    this.currentJob = this.queue.shift();

    logger.info(`Processing job ${this.currentJob.id}`);

    try {
      // Update status to processing
      this.currentJob.status = QUEUE_STATUS.PROCESSING;
      this.currentJob.startedAt = new Date();

      await db.update(
        `UPDATE generation_queue SET status = ?, started_at = NOW() WHERE generation_id = ?`,
        [QUEUE_STATUS.PROCESSING, this.currentJob.generationId]
      );

      await db.update(
        `UPDATE generations SET status = ? WHERE id = ?`,
        [GENERATION_STATUS.PROCESSING, this.currentJob.generationId]
      );

      // Emit progress event
      this.emit(WS_EVENTS.PROGRESS, {
        jobId: this.currentJob.id,
        generationId: this.currentJob.generationId,
        percent: 0,
        message: 'Starting generation...',
        status: QUEUE_STATUS.PROCESSING,
      });

      // Execute the job processor
      const result = await this.currentJob.data.processor(
        this.currentJob.data.params,
        (percent, message) => this.updateProgress(percent, message)
      );

      // Mark as completed
      this.currentJob.status = QUEUE_STATUS.COMPLETED;
      this.currentJob.completedAt = new Date();

      await db.update(
        `UPDATE generation_queue SET status = ?, completed_at = NOW() WHERE generation_id = ?`,
        [QUEUE_STATUS.COMPLETED, this.currentJob.generationId]
      );

      this.emit(WS_EVENTS.COMPLETED, {
        jobId: this.currentJob.id,
        generationId: this.currentJob.generationId,
        result,
      });

      logger.info(`Job ${this.currentJob.id} completed`);

    } catch (error) {
      logger.error(`Job ${this.currentJob.id} failed:`, error.message);

      this.currentJob.status = QUEUE_STATUS.FAILED;
      this.currentJob.completedAt = new Date();

      await db.update(
        `UPDATE generation_queue SET status = ?, completed_at = NOW() WHERE generation_id = ?`,
        [QUEUE_STATUS.FAILED, this.currentJob.generationId]
      );

      await db.update(
        `UPDATE generations SET status = ?, error_message = ? WHERE id = ?`,
        [GENERATION_STATUS.FAILED, error.message, this.currentJob.generationId]
      );

      this.emit(WS_EVENTS.FAILED, {
        jobId: this.currentJob.id,
        generationId: this.currentJob.generationId,
        error: error.message,
      });
    }

    this.currentJob = null;
    this.isProcessing = false;

    // Process next job
    this.processNext();
  }

  /**
   * Update progress for current job
   * @param {number} percent - Progress percentage
   * @param {string} message - Progress message
   */
  updateProgress(percent, message) {
    if (!this.currentJob) return;

    this.emit(WS_EVENTS.PROGRESS, {
      jobId: this.currentJob.id,
      generationId: this.currentJob.generationId,
      percent,
      message,
      status: QUEUE_STATUS.PROCESSING,
    });
  }

  /**
   * Cancel a job
   * @param {string} jobId - Job ID
   * @returns {boolean} Success
   */
  async cancelJob(jobId) {
    // Find in queue
    const index = this.queue.findIndex(j => j.id === jobId);
    
    if (index !== -1) {
      const job = this.queue.splice(index, 1)[0];
      
      await db.update(
        `UPDATE generation_queue SET status = ? WHERE generation_id = ?`,
        [QUEUE_STATUS.FAILED, job.generationId]
      );

      await db.update(
        `UPDATE generations SET status = ?, error_message = ? WHERE id = ?`,
        [GENERATION_STATUS.FAILED, 'Cancelled by user', job.generationId]
      );

      logger.info(`Job ${jobId} cancelled`);
      
      this.emit(WS_EVENTS.QUEUE_UPDATE, {
        action: 'cancelled',
        jobId,
        queueLength: this.queue.length,
      });

      return true;
    }

    // Cannot cancel current job (already processing)
    if (this.currentJob && this.currentJob.id === jobId) {
      logger.warn(`Cannot cancel job ${jobId} - already processing`);
      return false;
    }

    return false;
  }

  /**
   * Get queue status
   * @returns {Object} Queue status
   */
  getStatus() {
    return {
      queueLength: this.queue.length,
      isProcessing: this.isProcessing,
      currentJob: this.currentJob ? {
        id: this.currentJob.id,
        generationId: this.currentJob.generationId,
        startedAt: this.currentJob.startedAt,
      } : null,
      pendingJobs: this.queue.map(j => ({
        id: j.id,
        generationId: j.generationId,
        priority: j.priority,
        createdAt: j.createdAt,
      })),
    };
  }

  /**
   * Clear all pending jobs
   */
  async clearQueue() {
    for (const job of this.queue) {
      await db.update(
        `UPDATE generation_queue SET status = ? WHERE generation_id = ?`,
        [QUEUE_STATUS.FAILED, job.generationId]
      );
      
      await db.update(
        `UPDATE generations SET status = ?, error_message = ? WHERE id = ?`,
        [GENERATION_STATUS.FAILED, 'Queue cleared', job.generationId]
      );
    }

    this.queue = [];
    logger.info('Queue cleared');
    
    this.emit(WS_EVENTS.QUEUE_UPDATE, {
      action: 'cleared',
      queueLength: 0,
    });
  }

  /**
   * Reset stuck jobs on startup
   */
  async resetStuckJobs() {
    try {
      // Reset any jobs stuck in 'processing' status
      await db.update(
        `UPDATE generation_queue SET status = ? WHERE status = ?`,
        [QUEUE_STATUS.FAILED, QUEUE_STATUS.PROCESSING]
      );

      await db.update(
        `UPDATE generations SET status = ?, error_message = ? WHERE status = ?`,
        [GENERATION_STATUS.FAILED, 'Server restarted', GENERATION_STATUS.PROCESSING]
      );

      logger.info('Reset stuck jobs');
    } catch (error) {
      logger.error('Error resetting stuck jobs:', error.message);
    }
  }
}

// Singleton instance
const queueService = new QueueService();

module.exports = queueService;
