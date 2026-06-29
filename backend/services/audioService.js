/**
 * Audio processing service using fluent-ffmpeg
 */

const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');
const { ensureDir, fileExists } = require('../utils/fileHelpers');

class AudioService {
  constructor() {
    this.storagePath = process.env.STORAGE_PATH || './storage';
  }

  /**
   * Get audio duration using ffprobe
   * @param {string} filePath - Path to audio file
   * @returns {Promise<number>} Duration in seconds
   */
  async getAudioDuration(filePath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) {
          logger.error('Error getting audio duration:', err.message);
          reject(err);
          return;
        }
        resolve(metadata.format.duration || 0);
      });
    });
  }

  /**
   * Get audio metadata
   * @param {string} filePath - Path to audio file
   * @returns {Promise<Object>} Audio metadata
   */
  async getAudioMetadata(filePath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) {
          reject(err);
          return;
        }
        
        const audioStream = metadata.streams.find(s => s.codec_type === 'audio');
        
        resolve({
          duration: metadata.format.duration || 0,
          bitrate: metadata.format.bit_rate,
          size: metadata.format.size,
          format: metadata.format.format_name,
          sampleRate: audioStream?.sample_rate,
          channels: audioStream?.channels,
          codec: audioStream?.codec_name,
        });
      });
    });
  }

  /**
   * Merge multiple audio files into one
   * @param {Array<string>} inputPaths - Paths to input audio files
   * @param {string} outputPath - Path for output file
   * @returns {Promise<string>} Output file path
   */
  async mergeAudioFiles(inputPaths, outputPath) {
    // Validate inputs exist
    for (const inputPath of inputPaths) {
      if (!(await fileExists(inputPath))) {
        throw new Error(`Input file not found: ${inputPath}`);
      }
    }

    await ensureDir(path.dirname(outputPath));

    return new Promise((resolve, reject) => {
      // Create a text file with input file list for concat
      const listPath = path.join(this.storagePath, 'temp', `concat_${uuidv4()}.txt`);
      const listContent = inputPaths.map(p => `file '${p}'`).join('\n');
      
      fs.writeFile(listPath, listContent)
        .then(() => {
          ffmpeg()
            .input(listPath)
            .inputOptions(['-f', 'concat', '-safe', '0'])
            .outputOptions(['-c', 'copy'])
            .output(outputPath)
            .on('end', async () => {
              // Clean up list file
              await fs.unlink(listPath).catch(() => {});
              logger.info(`Merged ${inputPaths.length} audio files to ${outputPath}`);
              resolve(outputPath);
            })
            .on('error', async (err) => {
              await fs.unlink(listPath).catch(() => {});
              logger.error('Error merging audio files:', err.message);
              reject(err);
            })
            .run();
        })
        .catch(reject);
    });
  }

  /**
   * Convert audio to different format
   * @param {string} inputPath - Input file path
   * @param {string} outputPath - Output file path
   * @param {string} format - Target format (wav, mp3, flac)
   * @returns {Promise<string>} Output file path
   */
  async convertFormat(inputPath, outputPath, format) {
    if (!(await fileExists(inputPath))) {
      throw new Error(`Input file not found: ${inputPath}`);
    }

    await ensureDir(path.dirname(outputPath));

    return new Promise((resolve, reject) => {
      let command = ffmpeg(inputPath);

      // Apply format-specific settings
      switch (format) {
        case 'mp3':
          command = command
            .audioCodec('libmp3lame')
            .audioBitrate('192k');
          break;
        case 'flac':
          command = command
            .audioCodec('flac')
            .audioChannels(2);
          break;
        case 'wav':
        default:
          command = command
            .audioCodec('pcm_s16le')
            .audioFrequency(44100);
          break;
      }

      command
        .output(outputPath)
        .on('end', () => {
          logger.info(`Converted audio to ${format}: ${outputPath}`);
          resolve(outputPath);
        })
        .on('error', (err) => {
          logger.error('Error converting audio:', err.message);
          reject(err);
        })
        .run();
    });
  }

  /**
   * Trim audio to specified range
   * @param {string} inputPath - Input file path
   * @param {string} outputPath - Output file path
   * @param {number} startSec - Start time in seconds
   * @param {number} endSec - End time in seconds
   * @returns {Promise<string>} Output file path
   */
  async trimAudio(inputPath, outputPath, startSec, endSec) {
    if (!(await fileExists(inputPath))) {
      throw new Error(`Input file not found: ${inputPath}`);
    }

    await ensureDir(path.dirname(outputPath));
    const duration = endSec - startSec;

    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .setStartTime(startSec)
        .setDuration(duration)
        .output(outputPath)
        .on('end', () => {
          logger.info(`Trimmed audio: ${outputPath}`);
          resolve(outputPath);
        })
        .on('error', (err) => {
          logger.error('Error trimming audio:', err.message);
          reject(err);
        })
        .run();
    });
  }

  /**
   * Add silence at beginning or end of audio
   * @param {string} inputPath - Input file path
   * @param {string} outputPath - Output file path
   * @param {number} silenceMs - Silence duration in milliseconds
   * @param {string} position - 'start' or 'end'
   * @returns {Promise<string>} Output file path
   */
  async addSilence(inputPath, outputPath, silenceMs, position = 'end') {
    if (!(await fileExists(inputPath))) {
      throw new Error(`Input file not found: ${inputPath}`);
    }

    await ensureDir(path.dirname(outputPath));
    const silenceSec = silenceMs / 1000;

    return new Promise((resolve, reject) => {
      let filterComplex;
      
      if (position === 'start') {
        filterComplex = `aevalsrc=0:d=${silenceSec}[silence];[silence][0:a]concat=n=2:v=0:a=1[out]`;
      } else {
        filterComplex = `aevalsrc=0:d=${silenceSec}[silence];[0:a][silence]concat=n=2:v=0:a=1[out]`;
      }

      ffmpeg(inputPath)
        .complexFilter(filterComplex)
        .outputOptions(['-map', '[out]'])
        .output(outputPath)
        .on('end', () => {
          logger.info(`Added ${silenceMs}ms silence to ${position}: ${outputPath}`);
          resolve(outputPath);
        })
        .on('error', (err) => {
          logger.error('Error adding silence:', err.message);
          reject(err);
        })
        .run();
    });
  }

  /**
   * Normalize audio volume
   * @param {string} inputPath - Input file path
   * @param {string} outputPath - Output file path
   * @returns {Promise<string>} Output file path
   */
  async normalizeVolume(inputPath, outputPath) {
    if (!(await fileExists(inputPath))) {
      throw new Error(`Input file not found: ${inputPath}`);
    }

    await ensureDir(path.dirname(outputPath));

    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .audioFilters('loudnorm=I=-16:TP=-1.5:LRA=11')
        .output(outputPath)
        .on('end', () => {
          logger.info(`Normalized audio: ${outputPath}`);
          resolve(outputPath);
        })
        .on('error', (err) => {
          logger.error('Error normalizing audio:', err.message);
          reject(err);
        })
        .run();
    });
  }

  /**
   * Generate waveform data for visualization
   * @param {string} inputPath - Input file path
   * @param {number} samples - Number of samples to return
   * @returns {Promise<Array<number>>} Waveform data
   */
  async getWaveformData(inputPath, samples = 200) {
    // This is a simplified implementation
    // In production, you'd use a proper waveform generation library
    return new Promise((resolve, reject) => {
      const data = [];
      
      ffmpeg(inputPath)
        .audioFilters(`aformat=channel_layouts=mono,compand,astats=metadata=1:reset=1`)
        .format('null')
        .output('-')
        .on('stderr', (line) => {
          // Parse RMS values from ffmpeg output
          const match = line.match(/RMS level dB: ([-\d.]+)/);
          if (match) {
            data.push(parseFloat(match[1]));
          }
        })
        .on('end', () => {
          // Normalize and sample the data
          const normalized = data.map(v => Math.pow(10, v / 20));
          const step = Math.max(1, Math.floor(normalized.length / samples));
          const sampled = [];
          
          for (let i = 0; i < normalized.length; i += step) {
            if (sampled.length >= samples) break;
            sampled.push(normalized[i]);
          }
          
          resolve(sampled);
        })
        .on('error', reject)
        .run();
    });
  }
}

// Singleton instance
const audioService = new AudioService();

module.exports = audioService;
