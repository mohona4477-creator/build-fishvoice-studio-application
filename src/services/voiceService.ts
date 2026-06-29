/**
 * Voice service - handles voice profile operations
 */

import { get, put, del, postFormData, isBackendAvailable } from './api';
import { Voice } from '../types';
import { mockVoices } from '../data/mockData';

/**
 * Get all voices
 */
export async function getAllVoices(filters?: {
  search?: string;
  language?: string;
  favorites?: boolean;
  presets?: boolean;
}): Promise<Voice[]> {
  if (!isBackendAvailable()) {
    // Return mock voices with filtering
    let voices = [...mockVoices];
    
    if (filters?.search) {
      const query = filters.search.toLowerCase();
      voices = voices.filter(v => 
        v.name.toLowerCase().includes(query) ||
        v.description.toLowerCase().includes(query)
      );
    }
    
    if (filters?.favorites) {
      voices = voices.filter(v => v.isFavorite);
    }
    
    if (filters?.presets !== undefined) {
      voices = voices.filter(v => v.isPreset === filters.presets);
    }
    
    if (filters?.language) {
      voices = voices.filter(v => v.language === filters.language);
    }
    
    return voices;
  }

  const params = new URLSearchParams();
  if (filters?.search) params.set('search', filters.search);
  if (filters?.language) params.set('language', filters.language);
  if (filters?.favorites) params.set('favorites', 'true');
  if (filters?.presets !== undefined) params.set('presets', String(filters.presets));

  const response = await get<Voice[]>(`/voices?${params}`);
  return response.data || mockVoices;
}

/**
 * Get voice by ID
 */
export async function getVoiceById(id: number): Promise<Voice | null> {
  if (!isBackendAvailable()) {
    return mockVoices.find(v => v.id === id) || null;
  }

  const response = await get<Voice>(`/voices/${id}`);
  return response.data || null;
}

/**
 * Create a new voice
 */
export async function createVoice(
  data: {
    name: string;
    description?: string;
    language?: string;
    avatarColor?: string;
  },
  audioFile?: File
): Promise<Voice | null> {
  if (!isBackendAvailable()) {
    // Create mock voice
    const newVoice: Voice = {
      id: Date.now(),
      name: data.name,
      description: data.description || '',
      language: data.language || 'en',
      avatarColor: data.avatarColor || '#6366f1',
      isPreset: false,
      isFavorite: false,
      referenceAudioPath: audioFile ? `/voices/${audioFile.name}` : null,
      settings: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockVoices.push(newVoice);
    return newVoice;
  }

  const formData = new FormData();
  formData.append('name', data.name);
  if (data.description) formData.append('description', data.description);
  if (data.language) formData.append('language', data.language);
  if (data.avatarColor) formData.append('avatarColor', data.avatarColor);
  if (audioFile) formData.append('reference_audio', audioFile);

  const response = await postFormData<Voice>('/voices', formData);
  return response.data || null;
}

/**
 * Update a voice
 */
export async function updateVoice(
  id: number,
  data: Partial<Voice>
): Promise<Voice | null> {
  if (!isBackendAvailable()) {
    const index = mockVoices.findIndex(v => v.id === id);
    if (index !== -1) {
      mockVoices[index] = { ...mockVoices[index], ...data, updatedAt: new Date().toISOString() };
      return mockVoices[index];
    }
    return null;
  }

  const response = await put<Voice>(`/voices/${id}`, data);
  return response.data || null;
}

/**
 * Delete a voice
 */
export async function deleteVoice(id: number): Promise<boolean> {
  if (!isBackendAvailable()) {
    const index = mockVoices.findIndex(v => v.id === id);
    if (index !== -1) {
      mockVoices.splice(index, 1);
      return true;
    }
    return false;
  }

  const response = await del(`/voices/${id}`);
  return response.success;
}

/**
 * Toggle voice favorite status
 */
export async function toggleFavorite(id: number): Promise<Voice | null> {
  const voice = await getVoiceById(id);
  if (!voice) return null;
  
  return updateVoice(id, { isFavorite: !voice.isFavorite });
}

/**
 * Test voice with preview text
 */
export async function testVoice(
  id: number,
  text: string
): Promise<Blob | null> {
  if (!isBackendAvailable()) {
    // Return empty audio blob in demo mode
    await new Promise(resolve => setTimeout(resolve, 1500));
    return new Blob([], { type: 'audio/wav' });
  }

  try {
    const response = await fetch(`/api/voices/${id}/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    
    if (response.ok) {
      return await response.blob();
    }
    return null;
  } catch {
    return null;
  }
}
