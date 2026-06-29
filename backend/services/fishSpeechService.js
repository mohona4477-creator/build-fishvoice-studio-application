/**
 * Fish Speech AI Service
 * Handles communication with the Fish Speech TTS engine
 */

const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const ProcessManager = require('../utils/processManager');
const logger = require('../utils/logger');
const { ensureDir } = require('../utils/fileHelpers');

class FishSpeechService {
  constructor() {
    this.processManager = new ProcessManager();
    this.baseURL = this.getBaseURL();
    this.healthCheckInterval = null;
    this.isHealthy = false;
  }

  /**
   * Get the Fish Speech API base URL
   */
  getBaseURL() {
    const host = process.env.FISH_SPEECH_HOST || 'localhost';
    const port = process.env.FISH_SPEECH_PORT || 8080;
    return `http://${host}:${port}`;
  }

  /**
   * Check if Fish Speech engine is running
   * @returns {Promise<boolean>}
   */
  async checkHealth() {
    try {
      const response = await axios.get(`${this.baseURL}/health`, {
        timeout: 3000,
      });
      this.isHealthy = response.status === 200;
      return this.isHealthy;
    } catch (error) {
      this.isHealthy = false;
      return false;
    }
  }

  /**
   * Get engine status with details
   * @returns {Promise<Object>}
   */
  async getStatus() {
    const isRunning = await this.checkHealth();
    
    return {
      running: isRunning,
      gpuName: isRunning ? 'NVIDIA GPU' : null, // Would get from actual API
      vram: isRunning ? 16384 : null,
      uptime: this.processManager.getUptime(),
      version: isRunning ? 'Fish Speech v1.4.0' : null,
      baseURL: this.baseURL,
    };
  }

  /**
   * Start the Fish Speech engine
   * @returns {Promise<void>}
   */
  async startEngine() {
    const fishSpeechPath = process.env.FISH_SPEECH_PATH || './fish-speech';
    
    logger.info('Starting Fish Speech engine...');
    
    try {
      await this.processManager.start('python', ['-m', 'tools.api_server', '--listen', '0.0.0.0:8080'], {
        cwd: fishSpeechPath,
        timeout: 90000,
        readyPattern: /Uvicorn running|Application startup complete/i,
      });
      
      logger.info('Fish Speech engine started successfully');
      
      // Start health check interval
      this.startHealthCheck();
      
    } catch (error) {
      logger.error('Failed to start Fish Speech engine:', error.message);
      throw error;
    }
  }

  /**
   * Stop the Fish Speech engine
   * @returns {Promise<void>}
   */
  async stopEngine() {
    logger.info('Stopping Fish Speech engine...');
    
    this.stopHealthCheck();
    await this.processManager.stop();
    this.isHealthy = false;
    
    logger.info('Fish Speech engine stopped');
  }

  /**
   * Start periodic health checks
   */
  startHealthCheck() {
    if (this.healthCheckInterval) return;
    
    this.healthCheckInterval = setInterval(async () => {
      await this.checkHealth();
    }, 10000);
  }

  /**
   * Stop periodic health checks
   */
  stopHealthCheck() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
  }

  /**
   * Generate speech from text
   * @param {Object} options - Generation options
   * @returns {Promise<Object>} - { outputPath, duration }
   */
  async generateSpeech({
    text,
    referenceAudioPath = null,
    speed = 1.0,
    temperature = 0.7,
    topP = 0.8,
    outputPath,
    format = 'wav',
  }) {
    // Check if engine is running
    const isHealthy = await this.checkHealth();
    if (!isHealthy) {
      throw new Error('Fish Speech engine is not running');
    }

    logger.info(`Generating speech: ${text.substring(0, 50)}...`);

    try {
      // Prepare form data
      const formData = new FormData();
      formData.append('text', text);
      formData.append('speed', speed.toString());
      formData.append('temperature', temperature.toString());
      formData.append('top_p', topP.toString());
      formData.append('format', format);

      // Add reference audio if provided
      if (referenceAudioPath && fs.existsSync(referenceAudioPath)) {
        formData.append('reference_audio', fs.createReadStream(referenceAudioPath));
      }

      // Make request to Fish Speech API
      const response = await axios.post(`${this.baseURL}/v1/tts`, formData, {
        headers: formData.getHeaders(),
        responseType: 'arraybuffer',
        timeout: 300000, // 5 minute timeout for long generations
      });

      // Ensure output directory exists
      await ensureDir(path.dirname(outputPath));

      // Write audio to file
      fs.writeFileSync(outputPath, Buffer.from(response.data));

      // Get audio duration (simplified - in real app would use ffprobe)
      const stats = fs.statSync(outputPath);
      const estimatedDuration = stats.size / (44100 * 2); // Rough estimate for WAV

      logger.info(`Speech generated successfully: ${outputPath}`);

      return {
        outputPath,
        duration: estimatedDuration,
        fileSize: stats.size,
      };

    } catch (error) {
      logger.error('Speech generation failed:', error.message);
      throw error;
    }
  }

  /**
   * Generate preview (short text, no saving to DB)
   * @param {Object} options - Generation options
   * @returns {Promise<Buffer>} - Audio buffer
   */
  async generatePreview({
    text,
    referenceAudioPath = null,
    speed = 1.0,
    temperature = 0.7,
    topP = 0.8,
  }) {
    // Limit preview text length
    const previewText = text.substring(0, 200);

    // Check if engine is running
    const isHealthy = await this.checkHealth();
    if (!isHealthy) {
      throw new Error('Fish Speech engine is not running');
    }

    logger.info(`Generating preview: ${previewText.substring(0, 30)}...`);

    try {
      const formData = new FormData();
      formData.append('text', previewText);
      formData.append('speed', speed.toString());
      formData.append('temperature', temperature.toString());
      formData.append('top_p', topP.toString());
      formData.append('format', 'wav');

      if (referenceAudioPath && fs.existsSync(referenceAudioPath)) {
        formData.append('reference_audio', fs.createReadStream(referenceAudioPath));
      }

      const response = await axios.post(`${this.baseURL}/v1/tts`, formData, {
        headers: formData.getHeaders(),
        responseType: 'arraybuffer',
        timeout: 60000,
      });

      return Buffer.from(response.data);

    } catch (error) {
      logger.error('Preview generation failed:', error.message);
      throw error;
    }
  }

  /**
   * Get available presets/voices from Fish Speech
   * @returns {Promise<Array>}
   */
  async getPresets() {
    try {
      const response = await axios.get(`${this.baseURL}/v1/voices`, {
        timeout: 5000,
      });
      return response.data;
    } catch (error) {
      // Return empty array if endpoint doesn't exist
      return [];
    }
  }

  /**
   * Get engine logs
   * @param {number} count - Number of log entries
   * @returns {Array}
   */
  getLogs(count = 100) {
    return this.processManager.getLogs(count);
  }
}

// Singleton instance
const fishSpeechService = new FishSpeechService();

module.exports = fishSpeechService;
