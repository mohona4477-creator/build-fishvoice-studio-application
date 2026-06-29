/**
 * TTS service - handles text-to-speech generation
 */

import { post, isBackendAvailable } from './api';
import { Generation } from '../types';
import { generateId, estimateDuration } from '../utils/audioUtils';

interface GenerateOptions {
  text: string;
  voiceId?: number;
  projectId?: number;
  title?: string;
  speed?: number;
  temperature?: number;
  topP?: number;
  repetitionPenalty?: number;
  format?: 'wav' | 'mp3' | 'flac';
  segmentOrder?: number;
}

interface GenerateResult {
  success: boolean;
  generationId?: number;
  jobId?: string;
  error?: string;
}

/**
 * Generate speech from text
 */
export async function generateSpeech(options: GenerateOptions): Promise<GenerateResult> {
  if (!isBackendAvailable()) {
    // Simulate generation in demo mode
    await simulateGeneration();
    
    return {
      success: true,
      generationId: Date.now(),
      jobId: generateId(),
    };
  }

  const response = await post<{ generationId: number; jobId: string }>('/tts/generate', {
    text: options.text,
    voiceId: options.voiceId,
    projectId: options.projectId,
    title: options.title,
    speed: options.speed || 1.0,
    temperature: options.temperature || 0.7,
    topP: options.topP || 0.8,
    repetitionPenalty: options.repetitionPenalty || 1.2,
    format: options.format || 'wav',
    segmentOrder: options.segmentOrder || 0,
  });

  if (response.success && response.data) {
    return {
      success: true,
      generationId: response.data.generationId,
      jobId: response.data.jobId,
    };
  }

  return {
    success: false,
    error: response.error || 'Generation failed',
  };
}

/**
 * Generate preview (short text, no saving)
 */
export async function generatePreview(
  text: string,
  voiceId?: number,
  options?: {
    speed?: number;
    temperature?: number;
    topP?: number;
  }
): Promise<Blob | null> {
  if (!isBackendAvailable()) {
    // Return empty blob in demo mode
    await new Promise(resolve => setTimeout(resolve, 1500));
    return new Blob([], { type: 'audio/wav' });
  }

  try {
    const response = await fetch('/api/tts/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        voiceId,
        ...options,
      }),
    });

    if (response.ok) {
      return await response.blob();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Merge multiple segments into one audio file
 */
export async function mergeSegments(
  generationIds: number[],
  outputFormat: 'wav' | 'mp3' | 'flac' = 'wav'
): Promise<{ success: boolean; downloadUrl?: string; error?: string }> {
  if (!isBackendAvailable()) {
    await new Promise(resolve => setTimeout(resolve, 2000));
    return {
      success: true,
      downloadUrl: '/audio/merged_demo.wav',
    };
  }

  const response = await post<{ path: string }>('/tts/merge-segments', {
    generationIds,
    outputFormat,
  });

  if (response.success && response.data) {
    return {
      success: true,
      downloadUrl: response.data.path,
    };
  }

  return {
    success: false,
    error: response.error || 'Merge failed',
  };
}

/**
 * Cancel a generation job
 */
export async function cancelGeneration(jobId: string): Promise<boolean> {
  if (!isBackendAvailable()) {
    return true;
  }

  const response = await fetch(`/api/tts/cancel/${jobId}`, {
    method: 'DELETE',
  });
  return response.ok;
}

/**
 * Get queue status
 */
export async function getQueueStatus(): Promise<{
  queueLength: number;
  isProcessing: boolean;
  currentJob: string | null;
}> {
  if (!isBackendAvailable()) {
    return {
      queueLength: 0,
      isProcessing: false,
      currentJob: null,
    };
  }

  const response = await fetch('/api/tts/queue');
  if (response.ok) {
    const data = await response.json();
    return data.data;
  }

  return {
    queueLength: 0,
    isProcessing: false,
    currentJob: null,
  };
}

/**
 * Simulate generation process for demo mode
 */
async function simulateGeneration(): Promise<void> {
  const steps = 4;
  for (let i = 0; i < steps; i++) {
    await new Promise(resolve => setTimeout(resolve, 800));
  }
}

/**
 * Create a mock generation result
 */
export function createMockGeneration(
  options: GenerateOptions,
  _voiceName?: string
): Generation {
  const duration = estimateDuration(options.text, options.speed || 1);
  
  return {
    id: Date.now(),
    projectId: options.projectId || null,
    voiceId: options.voiceId || null,
    title: options.title || 'Generated Audio',
    inputText: options.text,
    outputFilePath: `/audio/demo_${Date.now()}.${options.format || 'wav'}`,
    outputFormat: options.format || 'wav',
    durationSeconds: duration,
    fileSizeBytes: duration * 44100 * 2, // Rough WAV estimate
    segmentOrder: options.segmentOrder || 0,
    speed: options.speed || 1.0,
    temperature: options.temperature || 0.7,
    topP: options.topP || 0.8,
    repetitionPenalty: options.repetitionPenalty || 1.2,
    status: 'completed',
    errorMessage: null,
    processingTimeSeconds: duration * 0.5,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}
