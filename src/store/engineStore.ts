import { create } from 'zustand';
import { EngineStatus } from '../types';

interface EngineState {
  // State
  isRunning: boolean;
  isLoading: boolean;
  gpuInfo: {
    name: string | null;
    vram: number | null;
  } | null;
  uptime: number | null;
  version: string | null;
  lastChecked: Date | null;
  error: string | null;

  // Actions
  fetchStatus: () => Promise<void>;
  startEngine: () => Promise<boolean>;
  stopEngine: () => Promise<boolean>;
  setStatus: (status: EngineStatus) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useEngineStore = create<EngineState>((set, get) => ({
  // Initial state
  isRunning: false,
  isLoading: false,
  gpuInfo: null,
  uptime: null,
  version: null,
  lastChecked: null,
  error: null,

  // Set status from API response
  setStatus: (status: EngineStatus) => {
    set({
      isRunning: status.running,
      gpuInfo: status.gpuName ? {
        name: status.gpuName,
        vram: status.vram,
      } : null,
      uptime: status.uptime,
      version: status.version,
      lastChecked: new Date(),
      error: null,
    });
  },

  setLoading: (loading: boolean) => {
    set({ isLoading: loading });
  },

  setError: (error: string | null) => {
    set({ error });
  },

  // Fetch current engine status
  fetchStatus: async () => {
    try {
      // Simulate API call - in real app, this would call the backend
      // For demo purposes, we'll simulate the engine being available
      const mockStatus: EngineStatus = {
        running: true,
        gpuName: 'NVIDIA RTX 4080',
        vram: 16384,
        uptime: 3600,
        version: 'Fish Speech v1.4.0',
      };

      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 200));

      get().setStatus(mockStatus);
    } catch (error) {
      set({
        error: 'Failed to check engine status',
        lastChecked: new Date(),
      });
    }
  },

  // Start the Fish Speech engine
  startEngine: async () => {
    set({ isLoading: true, error: null });

    try {
      // Simulate starting the engine
      await new Promise(resolve => setTimeout(resolve, 2000));

      set({
        isRunning: true,
        isLoading: false,
        gpuInfo: {
          name: 'NVIDIA RTX 4080',
          vram: 16384,
        },
        uptime: 0,
        version: 'Fish Speech v1.4.0',
        lastChecked: new Date(),
      });

      return true;
    } catch (error) {
      set({
        isLoading: false,
        error: 'Failed to start engine',
      });
      return false;
    }
  },

  // Stop the Fish Speech engine
  stopEngine: async () => {
    set({ isLoading: true, error: null });

    try {
      // Simulate stopping the engine
      await new Promise(resolve => setTimeout(resolve, 1000));

      set({
        isRunning: false,
        isLoading: false,
        gpuInfo: null,
        uptime: null,
        lastChecked: new Date(),
      });

      return true;
    } catch (error) {
      set({
        isLoading: false,
        error: 'Failed to stop engine',
      });
      return false;
    }
  },
}));

// Auto-poll engine status every 10 seconds
let pollInterval: NodeJS.Timeout | null = null;

export function startEnginePolling() {
  if (pollInterval) return;
  
  // Initial fetch
  useEngineStore.getState().fetchStatus();
  
  // Poll every 10 seconds
  pollInterval = setInterval(() => {
    useEngineStore.getState().fetchStatus();
  }, 10000);
}

export function stopEnginePolling() {
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
  }
}
