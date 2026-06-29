// Voice types
export interface Voice {
  id: number;
  name: string;
  description: string;
  language: string;
  referenceAudioPath: string | null;
  avatarColor: string;
  isPreset: boolean;
  isFavorite: boolean;
  settings: VoiceSettings | null;
  createdAt: string;
  updatedAt: string;
}

export interface VoiceSettings {
  speed?: number;
  temperature?: number;
  topP?: number;
}

// Project types
export interface Project {
  id: number;
  name: string;
  description: string;
  youtubeUrl: string | null;
  defaultVoiceId: number | null;
  status: 'draft' | 'in_progress' | 'completed';
  segmentCount?: number;
  totalDuration?: number;
  createdAt: string;
  updatedAt: string;
}

// Generation types
export interface Generation {
  id: number;
  projectId: number | null;
  voiceId: number | null;
  voice?: Voice;
  project?: Project;
  title: string;
  inputText: string;
  outputFilePath: string | null;
  outputFormat: 'wav' | 'mp3' | 'flac';
  durationSeconds: number;
  fileSizeBytes: number;
  segmentOrder: number;
  speed: number;
  temperature: number;
  topP: number;
  repetitionPenalty: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  errorMessage: string | null;
  processingTimeSeconds: number | null;
  createdAt: string;
  updatedAt: string;
}

// Segment type for studio
export interface Segment {
  id: string;
  text: string;
  voiceId: number | null;
  voice?: Voice;
  pauseBefore: number; // ms
  pauseAfter: number; // ms
  generationId?: number;
  audioUrl?: string;
  duration?: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
}

// Settings types
export interface Settings {
  defaultFormat: 'wav' | 'mp3' | 'flac';
  defaultSpeed: number;
  defaultTemperature: number;
  defaultTopP: number;
  defaultRepetitionPenalty: number;
  outputDirectory: string;
  theme: 'dark' | 'light' | 'system';
  autoStartEngine: boolean;
  maxStorageGb: number;
  fishSpeechHost: string;
  fishSpeechPort: number;
  autoCleanupDays: number;
}

// Engine status
export interface EngineStatus {
  running: boolean;
  gpuName: string | null;
  vram: number | null;
  uptime: number | null;
  version: string | null;
}

// Stats types
export interface DashboardStats {
  totalGenerations: number;
  totalDurationSeconds: number;
  totalVoices: number;
  storageUsedBytes: number;
  storageMaxBytes: number;
  generationsByDay: { date: string; count: number }[];
  topVoices: { voiceId: number; name: string; count: number }[];
  recentGenerations: Generation[];
}

// Queue job
export interface QueueJob {
  id: string;
  generationId: number;
  priority: number;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress: number;
  message: string;
}

// Pagination
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  totalPages: number;
}

// API Response
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
}

// WebSocket message
export interface WSMessage {
  event: string;
  jobId?: string;
  generationId?: number;
  percent?: number;
  message?: string;
  status?: string;
  data?: unknown;
}
