import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Voice, Segment } from '../types';
import { generateId, estimateDuration, splitByParagraphs } from '../utils/audioUtils';

interface StudioState {
  // Text and segments
  text: string;
  segments: Segment[];
  segmentMode: boolean;

  // Voice and settings
  selectedVoice: Voice | null;
  speed: number;
  temperature: number;
  topP: number;
  repetitionPenalty: number;
  outputFormat: 'wav' | 'mp3' | 'flac';

  // Generation state
  isGenerating: boolean;
  progress: number;
  progressMessage: string;
  currentJobId: string | null;
  generatedAudio: {
    url: string;
    duration: number;
    format: string;
  } | null;

  // Project context
  projectId: number | null;
  projectName: string | null;

  // Actions - Text
  setText: (text: string) => void;
  clearText: () => void;
  importText: (text: string) => void;
  
  // Actions - Segments
  setSegmentMode: (enabled: boolean) => void;
  addSegment: (text?: string) => void;
  updateSegment: (id: string, updates: Partial<Segment>) => void;
  removeSegment: (id: string) => void;
  reorderSegments: (fromIndex: number, toIndex: number) => void;
  splitIntoSegments: () => void;
  clearSegments: () => void;

  // Actions - Voice & Settings
  setVoice: (voice: Voice | null) => void;
  setSpeed: (speed: number) => void;
  setTemperature: (temperature: number) => void;
  setTopP: (topP: number) => void;
  setRepetitionPenalty: (penalty: number) => void;
  setOutputFormat: (format: 'wav' | 'mp3' | 'flac') => void;

  // Actions - Generation
  startGeneration: () => Promise<void>;
  cancelGeneration: () => void;
  setProgress: (progress: number, message?: string) => void;
  setGeneratedAudio: (audio: StudioState['generatedAudio']) => void;
  clearGeneratedAudio: () => void;

  // Actions - Project
  setProject: (projectId: number | null, projectName?: string) => void;
  
  // Actions - Utilities
  clearAll: () => void;
  getEstimatedDuration: () => number;
}

const initialState = {
  text: '',
  segments: [],
  segmentMode: false,
  selectedVoice: null,
  speed: 1.0,
  temperature: 0.7,
  topP: 0.8,
  repetitionPenalty: 1.2,
  outputFormat: 'wav' as const,
  isGenerating: false,
  progress: 0,
  progressMessage: '',
  currentJobId: null,
  generatedAudio: null,
  projectId: null,
  projectName: null,
};

export const useStudioStore = create<StudioState>()(
  persist(
    (set, get) => ({
      ...initialState,

      // Text actions
      setText: (text) => set({ text }),
      
      clearText: () => set({ text: '', segments: [] }),
      
      importText: (text) => {
        set({ text });
        // If in segment mode, auto-split
        if (get().segmentMode) {
          get().splitIntoSegments();
        }
      },

      // Segment actions
      setSegmentMode: (enabled) => {
        set({ segmentMode: enabled });
        if (enabled && get().segments.length === 0 && get().text) {
          get().splitIntoSegments();
        }
      },

      addSegment: (text = '') => {
        const newSegment: Segment = {
          id: generateId(),
          text,
          voiceId: get().selectedVoice?.id || null,
          voice: get().selectedVoice || undefined,
          pauseBefore: 0,
          pauseAfter: 500,
          status: 'pending',
        };
        set(state => ({ segments: [...state.segments, newSegment] }));
      },

      updateSegment: (id, updates) => {
        set(state => ({
          segments: state.segments.map(seg =>
            seg.id === id ? { ...seg, ...updates } : seg
          ),
        }));
      },

      removeSegment: (id) => {
        set(state => ({
          segments: state.segments.filter(seg => seg.id !== id),
        }));
      },

      reorderSegments: (fromIndex, toIndex) => {
        set(state => {
          const newSegments = [...state.segments];
          const [removed] = newSegments.splice(fromIndex, 1);
          newSegments.splice(toIndex, 0, removed);
          return { segments: newSegments };
        });
      },

      splitIntoSegments: () => {
        const { text, selectedVoice } = get();
        const paragraphs = splitByParagraphs(text);
        
        const segments: Segment[] = paragraphs.map(para => ({
          id: generateId(),
          text: para,
          voiceId: selectedVoice?.id || null,
          voice: selectedVoice || undefined,
          pauseBefore: 0,
          pauseAfter: 500,
          status: 'pending',
        }));

        set({ segments });
      },

      clearSegments: () => set({ segments: [] }),

      // Voice & Settings actions
      setVoice: (voice) => {
        set({ selectedVoice: voice });
        // Update segments with new default voice
        if (voice) {
          set(state => ({
            segments: state.segments.map(seg => 
              seg.voiceId === null ? { ...seg, voiceId: voice.id, voice } : seg
            ),
          }));
        }
      },

      setSpeed: (speed) => set({ speed }),
      setTemperature: (temperature) => set({ temperature }),
      setTopP: (topP) => set({ topP }),
      setRepetitionPenalty: (repetitionPenalty) => set({ repetitionPenalty }),
      setOutputFormat: (outputFormat) => set({ outputFormat }),

      // Generation actions
      startGeneration: async () => {
        const { text, segments, segmentMode, selectedVoice, speed } = get();
        
        if (!selectedVoice) {
          throw new Error('No voice selected');
        }

        const textToGenerate = segmentMode 
          ? segments.map(s => s.text).join('\n\n')
          : text;

        if (!textToGenerate.trim()) {
          throw new Error('No text to generate');
        }

        const jobId = generateId();
        
        set({
          isGenerating: true,
          progress: 0,
          progressMessage: 'Initializing...',
          currentJobId: jobId,
          generatedAudio: null,
        });

        try {
          // Simulate generation progress
          const steps = ['Initializing...', 'Processing text...', 'Generating audio...', 'Finalizing...'];
          
          for (let i = 0; i < steps.length; i++) {
            await new Promise(resolve => setTimeout(resolve, 800));
            
            // Check if cancelled
            if (get().currentJobId !== jobId) {
              return;
            }

            set({
              progress: ((i + 1) / steps.length) * 100,
              progressMessage: steps[i],
            });
          }

          // Simulate completed generation
          const duration = estimateDuration(textToGenerate, speed);
          
          set({
            isGenerating: false,
            progress: 100,
            progressMessage: 'Complete!',
            generatedAudio: {
              url: 'data:audio/wav;base64,', // Placeholder
              duration,
              format: get().outputFormat,
            },
          });

        } catch (error) {
          set({
            isGenerating: false,
            progress: 0,
            progressMessage: error instanceof Error ? error.message : 'Generation failed',
            currentJobId: null,
          });
          throw error;
        }
      },

      cancelGeneration: () => {
        set({
          isGenerating: false,
          progress: 0,
          progressMessage: 'Cancelled',
          currentJobId: null,
        });
      },

      setProgress: (progress, message) => {
        set({
          progress,
          progressMessage: message || get().progressMessage,
        });
      },

      setGeneratedAudio: (audio) => set({ generatedAudio: audio }),

      clearGeneratedAudio: () => set({ generatedAudio: null }),

      // Project actions
      setProject: (projectId, projectName) => {
        set({ projectId, projectName: projectName || null });
      },

      // Utility actions
      clearAll: () => set({ ...initialState }),

      getEstimatedDuration: () => {
        const { text, segments, segmentMode, speed } = get();
        const textToEstimate = segmentMode 
          ? segments.map(s => s.text).join(' ')
          : text;
        return estimateDuration(textToEstimate, speed);
      },
    }),
    {
      name: 'fishvoice-studio',
      partialize: (state) => ({
        speed: state.speed,
        temperature: state.temperature,
        topP: state.topP,
        repetitionPenalty: state.repetitionPenalty,
        outputFormat: state.outputFormat,
      }),
    }
  )
);
