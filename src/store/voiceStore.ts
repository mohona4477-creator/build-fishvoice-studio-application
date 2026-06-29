import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Voice } from '../types';
import { mockVoices } from '../data/mockData';

interface VoiceState {
  // State
  voices: Voice[];
  isLoading: boolean;
  selectedVoice: Voice | null;
  error: string | null;
  searchQuery: string;
  filters: {
    favorites: boolean;
    presets: boolean;
    custom: boolean;
    language: string | null;
  };

  // Actions
  fetchVoices: () => Promise<void>;
  createVoice: (voice: Omit<Voice, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Voice>;
  updateVoice: (id: number, updates: Partial<Voice>) => Promise<Voice | null>;
  deleteVoice: (id: number) => Promise<boolean>;
  toggleFavorite: (id: number) => Promise<void>;
  setSelectedVoice: (voice: Voice | null) => void;
  setSearchQuery: (query: string) => void;
  setFilters: (filters: Partial<VoiceState['filters']>) => void;
  getFilteredVoices: () => Voice[];
}

export const useVoiceStore = create<VoiceState>()(
  persist(
    (set, get) => ({
      // Initial state
      voices: mockVoices,
      isLoading: false,
      selectedVoice: null,
      error: null,
      searchQuery: '',
      filters: {
        favorites: false,
        presets: false,
        custom: false,
        language: null,
      },

      // Fetch all voices
      fetchVoices: async () => {
        set({ isLoading: true, error: null });

        try {
          // Simulate API call
          await new Promise(resolve => setTimeout(resolve, 300));
          
          // In real app, this would fetch from API
          // For now, use mock data
          set({ voices: mockVoices, isLoading: false });
        } catch (error) {
          set({ error: 'Failed to fetch voices', isLoading: false });
        }
      },

      // Create new voice
      createVoice: async (voiceData) => {
        set({ isLoading: true, error: null });

        try {
          await new Promise(resolve => setTimeout(resolve, 500));

          const newVoice: Voice = {
            ...voiceData,
            id: Date.now(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          set(state => ({
            voices: [...state.voices, newVoice],
            isLoading: false,
          }));

          return newVoice;
        } catch (error) {
          set({ error: 'Failed to create voice', isLoading: false });
          throw error;
        }
      },

      // Update voice
      updateVoice: async (id, updates) => {
        set({ isLoading: true, error: null });

        try {
          await new Promise(resolve => setTimeout(resolve, 300));

          let updatedVoice: Voice | null = null;

          set(state => ({
            voices: state.voices.map(v => {
              if (v.id === id) {
                updatedVoice = {
                  ...v,
                  ...updates,
                  updatedAt: new Date().toISOString(),
                };
                return updatedVoice;
              }
              return v;
            }),
            isLoading: false,
          }));

          return updatedVoice;
        } catch (error) {
          set({ error: 'Failed to update voice', isLoading: false });
          return null;
        }
      },

      // Delete voice
      deleteVoice: async (id) => {
        set({ isLoading: true, error: null });

        try {
          await new Promise(resolve => setTimeout(resolve, 300));

          set(state => ({
            voices: state.voices.filter(v => v.id !== id),
            selectedVoice: state.selectedVoice?.id === id ? null : state.selectedVoice,
            isLoading: false,
          }));

          return true;
        } catch (error) {
          set({ error: 'Failed to delete voice', isLoading: false });
          return false;
        }
      },

      // Toggle favorite
      toggleFavorite: async (id) => {
        const voice = get().voices.find(v => v.id === id);
        if (voice) {
          await get().updateVoice(id, { isFavorite: !voice.isFavorite });
        }
      },

      // Set selected voice
      setSelectedVoice: (voice) => {
        set({ selectedVoice: voice });
      },

      // Set search query
      setSearchQuery: (query) => {
        set({ searchQuery: query });
      },

      // Set filters
      setFilters: (filters) => {
        set(state => ({
          filters: { ...state.filters, ...filters },
        }));
      },

      // Get filtered voices
      getFilteredVoices: () => {
        const { voices, searchQuery, filters } = get();
        
        return voices.filter(voice => {
          // Search filter
          if (searchQuery) {
            const query = searchQuery.toLowerCase();
            const matchesSearch = 
              voice.name.toLowerCase().includes(query) ||
              voice.description.toLowerCase().includes(query);
            if (!matchesSearch) return false;
          }

          // Favorites filter
          if (filters.favorites && !voice.isFavorite) return false;

          // Presets filter
          if (filters.presets && !voice.isPreset) return false;

          // Custom filter
          if (filters.custom && voice.isPreset) return false;

          // Language filter
          if (filters.language && voice.language !== filters.language) return false;

          return true;
        });
      },
    }),
    {
      name: 'fishvoice-voices',
      partialize: (state) => ({ 
        voices: state.voices,
        selectedVoice: state.selectedVoice,
      }),
    }
  )
);
