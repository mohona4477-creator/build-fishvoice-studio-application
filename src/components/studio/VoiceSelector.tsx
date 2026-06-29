import { useEffect } from 'react';
import { PlusIcon } from '@heroicons/react/24/outline';
import { useVoiceStore } from '../../store/voiceStore';
import { useStudioStore } from '../../store/studioStore';
import { Voice } from '../../types';

interface VoiceSelectorProps {
  onCreateNew?: () => void;
}

export function VoiceSelector({ onCreateNew }: VoiceSelectorProps) {
  const { voices, fetchVoices, isLoading } = useVoiceStore();
  const { selectedVoice, setVoice } = useStudioStore();

  useEffect(() => {
    fetchVoices();
  }, [fetchVoices]);

  // Get initials from voice name
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((word) => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Sort: favorites first, then by name
  const sortedVoices = [...voices].sort((a, b) => {
    if (a.isFavorite !== b.isFavorite) return b.isFavorite ? 1 : -1;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="space-y-3">
      <h3 className="text-white font-semibold">Voice Selection</h3>

      {/* Horizontal scrollable voice list */}
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-zinc-700">
        {/* Create new voice button */}
        {onCreateNew && (
          <button
            onClick={onCreateNew}
            className="flex-shrink-0 w-20 h-24 flex flex-col items-center justify-center gap-2 border-2 border-dashed border-[#2a2a2a] hover:border-indigo-500 rounded-xl transition-colors group"
          >
            <div className="w-10 h-10 bg-indigo-500/20 rounded-full flex items-center justify-center group-hover:bg-indigo-500/30 transition-colors">
              <PlusIcon className="w-5 h-5 text-indigo-500" />
            </div>
            <span className="text-xs text-zinc-500 group-hover:text-zinc-300">New</span>
          </button>
        )}

        {/* Loading state */}
        {isLoading && (
          <>
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="flex-shrink-0 w-20 h-24 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-2 flex flex-col items-center justify-center gap-2"
              >
                <div className="w-10 h-10 rounded-full skeleton" />
                <div className="w-12 h-3 skeleton rounded" />
              </div>
            ))}
          </>
        )}

        {/* Voice cards */}
        {!isLoading &&
          sortedVoices.map((voice) => (
            <VoiceChip
              key={voice.id}
              voice={voice}
              isSelected={selectedVoice?.id === voice.id}
              onSelect={() => setVoice(voice)}
            />
          ))}
      </div>

      {/* Selected voice info */}
      {selectedVoice && (
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
              style={{ backgroundColor: selectedVoice.avatarColor }}
            >
              {getInitials(selectedVoice.name)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-medium truncate">{selectedVoice.name}</p>
              <p className="text-zinc-500 text-sm truncate">
                {selectedVoice.description || 'No description'}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#2a2a2a] text-zinc-400">
                {selectedVoice.language.toUpperCase()}
              </span>
              {selectedVoice.isPreset && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400">
                  Preset
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* No voice selected warning */}
      {!selectedVoice && !isLoading && (
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-3 text-yellow-500 text-sm">
          Please select a voice to generate speech
        </div>
      )}
    </div>
  );
}

// Voice chip component
function VoiceChip({
  voice,
  isSelected,
  onSelect,
}: {
  voice: Voice;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const initials = voice.name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <button
      onClick={onSelect}
      className={`flex-shrink-0 w-20 h-24 flex flex-col items-center justify-center gap-2 rounded-xl transition-all ${
        isSelected
          ? 'bg-indigo-600/20 border-2 border-indigo-500'
          : 'bg-[#1a1a1a] border border-[#2a2a2a] hover:border-indigo-500/50'
      }`}
    >
      <div className="relative">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm"
          style={{ backgroundColor: voice.avatarColor }}
        >
          {initials}
        </div>
        {voice.isFavorite && (
          <span className="absolute -top-1 -right-1 text-yellow-500 text-xs">★</span>
        )}
      </div>
      <span className="text-xs text-white truncate w-full px-1 text-center">
        {voice.name}
      </span>
    </button>
  );
}
