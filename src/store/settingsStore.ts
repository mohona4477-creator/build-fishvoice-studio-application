import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Settings } from '../types';
import { defaultSettings } from '../data/mockData';

interface SettingsState extends Settings {
  // Actions
  updateSettings: (settings: Partial<Settings>) => void;
  resetToDefaults: () => void;
  setTheme: (theme: Settings['theme']) => void;
  setDefaultFormat: (format: Settings['defaultFormat']) => void;
  setFishSpeechConfig: (host: string, port: number) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,

      updateSettings: (settings) => {
        set(state => ({ ...state, ...settings }));
      },

      resetToDefaults: () => {
        set(defaultSettings);
      },

      setTheme: (theme) => {
        set({ theme });
        // Apply theme to document
        if (theme === 'dark') {
          document.documentElement.classList.add('dark');
        } else if (theme === 'light') {
          document.documentElement.classList.remove('dark');
        } else {
          // System preference
          const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
          if (prefersDark) {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }
      },

      setDefaultFormat: (format) => {
        set({ defaultFormat: format });
      },

      setFishSpeechConfig: (host, port) => {
        set({ fishSpeechHost: host, fishSpeechPort: port });
      },
    }),
    {
      name: 'fishvoice-settings',
    }
  )
);
