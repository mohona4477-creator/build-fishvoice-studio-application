/**
 * Format bytes to human-readable file size
 * @param bytes - Size in bytes
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted string like "1.5 GB"
 */
export function formatFileSize(bytes: number, decimals: number = 2): string {
  if (!bytes || bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * Parse file size string to bytes
 * @param sizeStr - Size string like "1.5 GB"
 * @returns Size in bytes
 */
export function parseFileSize(sizeStr: string): number {
  const units: { [key: string]: number } = {
    bytes: 1,
    kb: 1024,
    mb: 1024 * 1024,
    gb: 1024 * 1024 * 1024,
    tb: 1024 * 1024 * 1024 * 1024,
  };

  const match = sizeStr.toLowerCase().match(/^([\d.]+)\s*(bytes|kb|mb|gb|tb)?$/);
  if (!match) return 0;

  const value = parseFloat(match[1]);
  const unit = match[2] || 'bytes';

  return Math.round(value * (units[unit] || 1));
}

/**
 * Format storage percentage
 */
export function formatStoragePercent(used: number, total: number): string {
  if (!total || total === 0) return '0%';
  const percent = (used / total) * 100;
  return `${percent.toFixed(1)}%`;
}

/**
 * Get storage status color based on usage percentage
 */
export function getStorageStatusColor(used: number, total: number): string {
  if (!total || total === 0) return 'green';
  const percent = (used / total) * 100;
  
  if (percent >= 90) return 'red';
  if (percent >= 75) return 'yellow';
  return 'green';
}
