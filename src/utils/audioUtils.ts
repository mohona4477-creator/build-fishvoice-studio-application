/**
 * Estimate speech duration based on text length
 * Average speaking rate is ~150 words per minute
 * @param text - Input text
 * @param speed - Speed multiplier (default: 1.0)
 * @returns Estimated duration in seconds
 */
export function estimateDuration(text: string, speed: number = 1.0): number {
  if (!text) return 0;
  
  const words = text.trim().split(/\s+/).filter(w => w.length > 0).length;
  const wordsPerMinute = 150;
  const baseMinutes = words / wordsPerMinute;
  const adjustedMinutes = baseMinutes / speed;
  
  return Math.round(adjustedMinutes * 60);
}

/**
 * Count words in text
 */
export function countWords(text: string): number {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(w => w.length > 0).length;
}

/**
 * Count characters in text
 */
export function countCharacters(text: string): number {
  if (!text) return 0;
  return text.length;
}

/**
 * Split text into segments by paragraphs
 */
export function splitByParagraphs(text: string): string[] {
  if (!text) return [];
  return text
    .split(/\n\n+/)
    .map(p => p.trim())
    .filter(p => p.length > 0);
}

/**
 * Split text into segments by sentences
 */
export function splitBySentences(text: string): string[] {
  if (!text) return [];
  return text
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

/**
 * Parse SRT subtitle file content
 */
export interface SRTEntry {
  index: number;
  startTime: string;
  endTime: string;
  text: string;
}

export function parseSRT(content: string): SRTEntry[] {
  const entries: SRTEntry[] = [];
  const blocks = content.trim().split(/\n\n+/);
  
  for (const block of blocks) {
    const lines = block.split('\n');
    if (lines.length < 3) continue;
    
    const index = parseInt(lines[0], 10);
    const timeLine = lines[1];
    const timeMatch = timeLine.match(/(\d{2}:\d{2}:\d{2},\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2},\d{3})/);
    
    if (timeMatch && !isNaN(index)) {
      entries.push({
        index,
        startTime: timeMatch[1],
        endTime: timeMatch[2],
        text: lines.slice(2).join('\n').trim(),
      });
    }
  }
  
  return entries;
}

/**
 * Convert SRT entries to plain text segments
 */
export function srtToSegments(entries: SRTEntry[]): string[] {
  return entries.map(entry => entry.text);
}

/**
 * Generate a unique ID
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Validate audio file type
 */
export function isValidAudioFile(file: File): boolean {
  const validTypes = [
    'audio/wav',
    'audio/mpeg',
    'audio/mp3',
    'audio/flac',
    'audio/x-flac',
    'audio/m4a',
    'audio/x-m4a',
    'audio/mp4',
    'audio/ogg',
    'audio/webm',
  ];
  
  return validTypes.includes(file.type) || 
         /\.(wav|mp3|flac|m4a|ogg|webm)$/i.test(file.name);
}

/**
 * Get audio format from file name or MIME type
 */
export function getAudioFormat(file: File): string {
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension && ['wav', 'mp3', 'flac', 'm4a', 'ogg', 'webm'].includes(extension)) {
    return extension;
  }
  
  const mimeMap: { [key: string]: string } = {
    'audio/wav': 'wav',
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
    'audio/flac': 'flac',
    'audio/m4a': 'm4a',
    'audio/mp4': 'm4a',
    'audio/ogg': 'ogg',
    'audio/webm': 'webm',
  };
  
  return mimeMap[file.type] || 'unknown';
}

/**
 * Create a blob URL from audio data
 */
export function createAudioBlobUrl(data: ArrayBuffer | Blob, mimeType: string = 'audio/wav'): string {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mimeType });
  return URL.createObjectURL(blob);
}

/**
 * Revoke a blob URL to free memory
 */
export function revokeAudioBlobUrl(url: string): void {
  if (url && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}
