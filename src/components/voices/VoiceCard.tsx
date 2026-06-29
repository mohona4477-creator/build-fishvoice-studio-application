import { useState } from 'react';
import { Menu, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import {
  StarIcon as StarOutline,
  EllipsisVerticalIcon,
  PencilIcon,
  TrashIcon,
  SpeakerWaveIcon,
  PlayIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import { Voice } from '../../types';

interface VoiceCardProps {
  voice: Voice;
  isSelected?: boolean;
  onSelect?: (voice: Voice) => void;
  onEdit?: (voice: Voice) => void;
  onDelete?: (voice: Voice) => void;
  onTest?: (voice: Voice) => void;
  onToggleFavorite?: (voice: Voice) => void;
  compact?: boolean;
}

export function VoiceCard({
  voice,
  isSelected = false,
  onSelect,
  onEdit,
  onDelete,
  onTest,
  onToggleFavorite,
  compact = false,
}: VoiceCardProps) {
  const [_isHovered, setIsHovered] = useState(false);

  // Get initials from voice name
  const initials = voice.name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  // Language flag emoji (simplified)
  const languageFlags: Record<string, string> = {
    en: '🇺🇸',
    es: '🇪🇸',
    fr: '🇫🇷',
    de: '🇩🇪',
    it: '🇮🇹',
    pt: '🇵🇹',
    zh: '🇨🇳',
    ja: '🇯🇵',
    ko: '🇰🇷',
  };

  if (compact) {
    return (
      <button
        onClick={() => onSelect?.(voice)}
        className={`flex flex-col items-center p-3 rounded-xl transition-all ${
          isSelected
            ? 'bg-indigo-600/20 border-2 border-indigo-500'
            : 'bg-[#1a1a1a] border border-[#2a2a2a] hover:border-indigo-500/50'
        }`}
      >
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold mb-2"
          style={{ backgroundColor: voice.avatarColor }}
        >
          {initials}
        </div>
        <span className="text-white text-xs font-medium truncate w-full text-center">
          {voice.name}
        </span>
      </button>
    );
  }

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onSelect?.(voice)}
      className={`relative bg-[#1a1a1a] border rounded-xl p-4 cursor-pointer transition-all ${
        isSelected
          ? 'border-indigo-500 ring-2 ring-indigo-500/20'
          : 'border-[#2a2a2a] hover:border-indigo-500/50'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg"
            style={{ backgroundColor: voice.avatarColor }}
          >
            {initials}
          </div>

          {/* Name and badges */}
          <div>
            <h3 className="text-white font-semibold">{voice.name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#2a2a2a] text-zinc-400">
                {languageFlags[voice.language] || ''} {voice.language.toUpperCase()}
              </span>
              {voice.isPreset ? (
                <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400">
                  Preset
                </span>
              ) : (
                <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400">
                  Custom
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Favorite button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite?.(voice);
          }}
          className="p-1.5 hover:bg-[#2a2a2a] rounded-lg transition-colors"
        >
          {voice.isFavorite ? (
            <StarSolid className="w-5 h-5 text-yellow-500" />
          ) : (
            <StarOutline className="w-5 h-5 text-zinc-500 hover:text-yellow-500" />
          )}
        </button>
      </div>

      {/* Description */}
      <p className="text-zinc-500 text-sm line-clamp-2 mb-4">
        {voice.description || 'No description'}
      </p>

      {/* Actions */}
      <div className="flex items-center justify-between">
        {/* Test button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onTest?.(voice);
          }}
          className="flex items-center gap-2 px-3 py-1.5 text-sm text-zinc-400 hover:text-white hover:bg-[#2a2a2a] rounded-lg transition-colors"
        >
          <PlayIcon className="w-4 h-4" />
          <span>Test</span>
        </button>

        {/* Menu */}
        <Menu as="div" className="relative">
          <Menu.Button
            onClick={(e) => e.stopPropagation()}
            className="p-1.5 text-zinc-500 hover:text-white hover:bg-[#2a2a2a] rounded-lg transition-colors"
          >
            <EllipsisVerticalIcon className="w-5 h-5" />
          </Menu.Button>

          <Transition
            as={Fragment}
            enter="transition ease-out duration-100"
            enterFrom="transform opacity-0 scale-95"
            enterTo="transform opacity-100 scale-100"
            leave="transition ease-in duration-75"
            leaveFrom="transform opacity-100 scale-100"
            leaveTo="transform opacity-0 scale-95"
          >
            <Menu.Items className="absolute right-0 bottom-full mb-2 w-40 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl shadow-xl overflow-hidden z-10">
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit?.(voice);
                    }}
                    className={`flex items-center gap-2 w-full px-3 py-2 text-sm ${
                      active ? 'bg-[#2a2a2a] text-white' : 'text-zinc-400'
                    }`}
                  >
                    <PencilIcon className="w-4 h-4" />
                    Edit
                  </button>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onTest?.(voice);
                    }}
                    className={`flex items-center gap-2 w-full px-3 py-2 text-sm ${
                      active ? 'bg-[#2a2a2a] text-white' : 'text-zinc-400'
                    }`}
                  >
                    <SpeakerWaveIcon className="w-4 h-4" />
                    Test Voice
                  </button>
                )}
              </Menu.Item>
              {!voice.isPreset && (
                <Menu.Item>
                  {({ active }) => (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete?.(voice);
                      }}
                      className={`flex items-center gap-2 w-full px-3 py-2 text-sm ${
                        active ? 'bg-red-500/10 text-red-500' : 'text-red-400'
                      }`}
                    >
                      <TrashIcon className="w-4 h-4" />
                      Delete
                    </button>
                  )}
                </Menu.Item>
              )}
            </Menu.Items>
          </Transition>
        </Menu>
      </div>

      {/* Selected indicator */}
      {isSelected && (
        <div className="absolute -top-1 -right-1 w-5 h-5 bg-indigo-500 rounded-full flex items-center justify-center">
          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
      )}
    </div>
  );
}
