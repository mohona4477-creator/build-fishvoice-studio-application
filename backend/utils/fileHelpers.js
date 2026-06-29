/**
 * File system helper utilities
 */

const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');
const logger = require('./logger');

/**
 * Ensure directory exists, create if not
 * @param {string} dirPath - Directory path
 */
async function ensureDir(dirPath) {
  try {
    await fs.mkdir(dirPath, { recursive: true });
  } catch (error) {
    if (error.code !== 'EEXIST') {
      throw error;
    }
  }
}

/**
 * Synchronous version of ensureDir
 */
function ensureDirSync(dirPath) {
  if (!fsSync.existsSync(dirPath)) {
    fsSync.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Check if file exists
 * @param {string} filePath - File path
 * @returns {Promise<boolean>}
 */
async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Delete file if exists
 * @param {string} filePath - File path
 * @returns {Promise<boolean>} True if deleted
 */
async function deleteFile(filePath) {
  try {
    await fs.unlink(filePath);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') {
      return false;
    }
    throw error;
  }
}

/**
 * Delete multiple files
 * @param {Array<string>} filePaths - Array of file paths
 * @returns {Promise<number>} Count of deleted files
 */
async function deleteFiles(filePaths) {
  let deleted = 0;
  for (const filePath of filePaths) {
    if (await deleteFile(filePath)) {
      deleted++;
    }
  }
  return deleted;
}

/**
 * Get file size in bytes
 * @param {string} filePath - File path
 * @returns {Promise<number>}
 */
async function getFileSize(filePath) {
  try {
    const stats = await fs.stat(filePath);
    return stats.size;
  } catch {
    return 0;
  }
}

/**
 * Get directory size recursively
 * @param {string} dirPath - Directory path
 * @returns {Promise<number>} Total size in bytes
 */
async function getDirSize(dirPath) {
  let totalSize = 0;
  
  try {
    const files = await fs.readdir(dirPath, { withFileTypes: true });
    
    for (const file of files) {
      const filePath = path.join(dirPath, file.name);
      
      if (file.isDirectory()) {
        totalSize += await getDirSize(filePath);
      } else {
        totalSize += await getFileSize(filePath);
      }
    }
  } catch (error) {
    logger.error('Error getting directory size:', error.message);
  }
  
  return totalSize;
}

/**
 * List files in directory
 * @param {string} dirPath - Directory path
 * @param {string} extension - Optional file extension filter
 * @returns {Promise<Array<string>>} Array of file paths
 */
async function listFiles(dirPath, extension = null) {
  try {
    const files = await fs.readdir(dirPath);
    let result = files.map(f => path.join(dirPath, f));
    
    if (extension) {
      result = result.filter(f => f.endsWith(extension));
    }
    
    return result;
  } catch {
    return [];
  }
}

/**
 * Copy file
 * @param {string} src - Source path
 * @param {string} dest - Destination path
 */
async function copyFile(src, dest) {
  await ensureDir(path.dirname(dest));
  await fs.copyFile(src, dest);
}

/**
 * Move file
 * @param {string} src - Source path
 * @param {string} dest - Destination path
 */
async function moveFile(src, dest) {
  await ensureDir(path.dirname(dest));
  await fs.rename(src, dest);
}

/**
 * Read JSON file
 * @param {string} filePath - File path
 * @returns {Promise<Object>}
 */
async function readJson(filePath) {
  const content = await fs.readFile(filePath, 'utf-8');
  return JSON.parse(content);
}

/**
 * Write JSON file
 * @param {string} filePath - File path
 * @param {Object} data - Data to write
 */
async function writeJson(filePath, data) {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, JSON.stringify(data, null, 2));
}

/**
 * Clean old files from directory
 * @param {string} dirPath - Directory path
 * @param {number} maxAgeDays - Maximum file age in days
 * @returns {Promise<number>} Number of deleted files
 */
async function cleanOldFiles(dirPath, maxAgeDays) {
  let deleted = 0;
  const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;
  const now = Date.now();
  
  try {
    const files = await fs.readdir(dirPath, { withFileTypes: true });
    
    for (const file of files) {
      if (file.isDirectory()) continue;
      
      const filePath = path.join(dirPath, file.name);
      const stats = await fs.stat(filePath);
      const age = now - stats.mtimeMs;
      
      if (age > maxAgeMs) {
        await deleteFile(filePath);
        deleted++;
      }
    }
  } catch (error) {
    logger.error('Error cleaning old files:', error.message);
  }
  
  return deleted;
}

module.exports = {
  ensureDir,
  ensureDirSync,
  fileExists,
  deleteFile,
  deleteFiles,
  getFileSize,
  getDirSize,
  listFiles,
  copyFile,
  moveFile,
  readJson,
  writeJson,
  cleanOldFiles,
};
