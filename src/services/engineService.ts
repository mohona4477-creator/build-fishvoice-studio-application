/**
 * Engine service - communicates with backend for engine control
 */

import { get, post, isBackendAvailable } from './api';
import { EngineStatus } from '../types';

/**
 * Get engine status
 */
export async function getEngineStatus(): Promise<EngineStatus> {
  if (!isBackendAvailable()) {
    // Return mock status when backend is unavailable
    return {
      running: true,
      gpuName: 'NVIDIA RTX 4080 (Demo)',
      vram: 16384,
      uptime: 3600,
      version: 'Fish Speech v1.4.0 (Demo Mode)',
    };
  }

  const response = await get<EngineStatus>('/engine/status');
  
  if (response.success && response.data) {
    return response.data;
  }
  
  // Fallback
  return {
    running: false,
    gpuName: null,
    vram: null,
    uptime: null,
    version: null,
  };
}

/**
 * Start the Fish Speech engine
 */
export async function startEngine(): Promise<{ success: boolean; message?: string }> {
  if (!isBackendAvailable()) {
    // Simulate in demo mode
    await new Promise(resolve => setTimeout(resolve, 2000));
    return { success: true, message: 'Engine started (demo mode)' };
  }

  const response = await post('/engine/start');
  return {
    success: response.success,
    message: response.error,
  };
}

/**
 * Stop the Fish Speech engine
 */
export async function stopEngine(): Promise<{ success: boolean; message?: string }> {
  if (!isBackendAvailable()) {
    // Simulate in demo mode
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { success: true, message: 'Engine stopped (demo mode)' };
  }

  const response = await post('/engine/stop');
  return {
    success: response.success,
    message: response.error,
  };
}

/**
 * Test connection to Fish Speech
 */
export async function testConnection(): Promise<boolean> {
  if (!isBackendAvailable()) {
    return true; // Demo mode always "connected"
  }

  const response = await get<{ connected: boolean }>('/engine/test');
  return response.success && response.data?.connected === true;
}

/**
 * Get engine logs
 */
export async function getEngineLogs(count: number = 100): Promise<string[]> {
  if (!isBackendAvailable()) {
    return [
      '[INFO] Demo mode - no actual logs',
      '[INFO] Fish Speech engine simulated',
    ];
  }

  const response = await get<Array<{ content: string }>>(`/engine/logs?count=${count}`);
  
  if (response.success && response.data) {
    return response.data.map(log => log.content);
  }
  
  return [];
}
