/**
 * Storage management service
 */

const path = require('path');
const archiver = require('archiver');
const fs = require('fs');
const logger = require('../utils/logger');
const { 
  ensureDir, 
  getDirSize, 
  cleanOldFiles, 
  deleteFile,
  fileExists,
} = require('../utils/fileHelpers');
const { STORAGE_DIRS } = require('../config/constants');

class StorageService {
  constructor() {
    this.basePath = process.env.STORAGE_PATH || './storage';
  }

  /**
   * Initialize storage directories
   */
  async initialize() {
    const dirs = Object.values(STORAGE_DIRS);
    
    for (const dir of dirs) {
      const fullPath = path.join(this.basePath, dir);
      await ensureDir(fullPath);
    }
    
    logger.info('Storage directories initialized');
  }

  /**
   * Get storage usage statistics
   * @returns {Promise<Object>}
   */
  async getStorageStats() {
    const stats = {
      total: 0,
      breakdown: {},
    };

    for (const [key, dir] of Object.entries(STORAGE_DIRS)) {
      const fullPath = path.join(this.basePath, dir);
      const size = await getDirSize(fullPath);
      stats.breakdown[key] = size;
      stats.total += size;
    }

    // Get max storage limit
    const maxStorageGb = parseInt(process.env.MAX_STORAGE_GB) || 50;
    stats.maxBytes = maxStorageGb * 1024 * 1024 * 1024;
    stats.usagePercent = (stats.total / stats.maxBytes) * 100;

    return stats;
  }

  /**
   * Get path for a specific storage type
   * @param {string} type - Storage type
   * @param {string} filename - Optional filename
   * @returns {string}
   */
  getPath(type, filename = '') {
    const dir = STORAGE_DIRS[type] || type;
    return path.join(this.basePath, dir, filename);
  }

  /**
   * Clean up old files
   * @param {number} maxAgeDays - Maximum file age
   * @returns {Promise<Object>} Cleanup results
   */
  async cleanup(maxAgeDays = null) {
    const days = maxAgeDays || parseInt(process.env.AUTO_CLEANUP_DAYS) || 30;
    const results = {
      deletedCount: 0,
      errors: [],
    };

    // Clean standalone audio
    try {
      const standaloneDeleted = await cleanOldFiles(
        this.getPath('STANDALONE'),
        days
      );
      results.deletedCount += standaloneDeleted;
    } catch (error) {
      results.errors.push(`Standalone cleanup: ${error.message}`);
    }

    // Clean temp files (always clean, short retention)
    try {
      const tempDeleted = await cleanOldFiles(
        this.getPath('TEMP'),
        1 // 1 day for temp files
      );
      results.deletedCount += tempDeleted;
    } catch (error) {
      results.errors.push(`Temp cleanup: ${error.message}`);
    }

    // Clean old exports
    try {
      const exportsDeleted = await cleanOldFiles(
        this.getPath('EXPORTS'),
        7 // 7 days for exports
      );
      results.deletedCount += exportsDeleted;
    } catch (error) {
      results.errors.push(`Exports cleanup: ${error.message}`);
    }

    logger.info(`Cleanup completed: ${results.deletedCount} files deleted`);
    return results;
  }

  /**
   * Create a ZIP archive of files
   * @param {Array<string>} filePaths - Paths to include
   * @param {string} outputPath - Output ZIP path
   * @param {Object} metadata - Optional metadata to include
   * @returns {Promise<string>} ZIP file path
   */
  async createZip(filePaths, outputPath, metadata = null) {
    await ensureDir(path.dirname(outputPath));

    return new Promise((resolve, reject) => {
      const output = fs.createWriteStream(outputPath);
      const archive = archiver('zip', {
        zlib: { level: 9 },
      });

      output.on('close', () => {
        logger.info(`ZIP created: ${outputPath} (${archive.pointer()} bytes)`);
        resolve(outputPath);
      });

      archive.on('error', (err) => {
        logger.error('ZIP creation error:', err.message);
        reject(err);
      });

      archive.pipe(output);

      // Add files
      for (const filePath of filePaths) {
        if (fs.existsSync(filePath)) {
          archive.file(filePath, { name: path.basename(filePath) });
        }
      }

      // Add metadata if provided
      if (metadata) {
        archive.append(JSON.stringify(metadata, null, 2), { name: 'metadata.json' });
      }

      archive.finalize();
    });
  }

  /**
   * Delete a generation's audio file
   * @param {string} filePath - File path
   * @returns {Promise<boolean>}
   */
  async deleteAudioFile(filePath) {
    if (!filePath) return false;
    
    const fullPath = path.isAbsolute(filePath) 
      ? filePath 
      : path.join(this.basePath, filePath);

    return deleteFile(fullPath);
  }

  /**
   * Check if file exists and is within storage
   * @param {string} filePath - File path
   * @returns {Promise<boolean>}
   */
  async validateFile(filePath) {
    if (!filePath) return false;
    
    const fullPath = path.isAbsolute(filePath) 
      ? filePath 
      : path.join(this.basePath, filePath);

    // Security check - ensure path is within storage
    const resolvedPath = path.resolve(fullPath);
    const resolvedBase = path.resolve(this.basePath);
    
    if (!resolvedPath.startsWith(resolvedBase)) {
      logger.warn(`Path traversal attempt: ${filePath}`);
      return false;
    }

    return fileExists(fullPath);
  }

  /**
   * Get the full path for a relative storage path
   * @param {string} relativePath - Relative path
   * @returns {string}
   */
  getFullPath(relativePath) {
    return path.join(this.basePath, relativePath);
  }
}

// Singleton instance
const storageService = new StorageService();

module.exports = storageService;
