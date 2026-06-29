import { PlayIcon, ArrowDownTrayIcon, TrashIcon } from '@heroicons/react/24/solid';
import { Generation } from '../../types';
import { formatDuration, formatRelativeTime } from '../../utils/formatTime';

import { useVoiceStore } from '../../store/voiceStore';
import { EmptyState } from '../common/EmptyState';
import { Skeleton } from '../common/Loader';
import toast from 'react-hot-toast';

interface RecentGenerationsProps {
  generations: Generation[];
  isLoading?: boolean;
  onPlay?: (generation: Generation) => void;
  onDownload?: (generation: Generation) => void;
  onDelete?: (generation: Generation) => void;
}

export function RecentGenerations({
  generations,
  isLoading = false,
  onPlay,
  onDownload,
  onDelete,
}: RecentGenerationsProps) {
  const { voices } = useVoiceStore();

  const getVoiceName = (voiceId: number | null) => {
    if (!voiceId) return 'Unknown';
    const voice = voices.find((v) => v.id === voiceId);
    return voice?.name || 'Unknown';
  };

  const getVoiceColor = (voiceId: number | null) => {
    if (!voiceId) return '#6366f1';
    const voice = voices.find((v) => v.id === voiceId);
    return voice?.avatarColor || '#6366f1';
  };

  if (isLoading) {
    return (
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
        <h3 className="text-white font-semibold mb-4">Recent Generations</h3>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-3 bg-[#111] rounded-lg">
              <Skeleton className="w-10 h-10 rounded-lg" />
              <div className="flex-1">
                <Skeleton className="h-4 w-32 mb-2" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="h-8 w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (generations.length === 0) {
    return (
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
        <h3 className="text-white font-semibold mb-4">Recent Generations</h3>
        <EmptyState
          icon="speaker"
          title="No generations yet"
          description="Start creating speech in the Studio!"
        />
      </div>
    );
  }

  return (
    <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold">Recent Generations</h3>
        <a
          href="/history"
          className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
        >
          View all →
        </a>
      </div>

      <div className="space-y-2">
        {generations.map((generation) => (
          <div
            key={generation.id}
            className="flex items-center gap-3 p-3 bg-[#111] hover:bg-[#151515] rounded-xl transition-colors group"
          >
            {/* Voice avatar */}
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-sm font-medium"
              style={{ backgroundColor: getVoiceColor(generation.voiceId) }}
            >
              {getVoiceName(generation.voiceId).slice(0, 2).toUpperCase()}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <p className="text-white font-medium truncate">
                {generation.title || 'Untitled'}
              </p>
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span>{getVoiceName(generation.voiceId)}</span>
                <span>•</span>
                <span>{formatDuration(generation.durationSeconds)}</span>
                <span>•</span>
                <span>{formatRelativeTime(generation.createdAt)}</span>
              </div>
            </div>

            {/* Status badge */}
            <span
              className={`px-2 py-0.5 text-xs rounded-full ${
                generation.status === 'completed'
                  ? 'bg-green-500/20 text-green-500'
                  : generation.status === 'failed'
                  ? 'bg-red-500/20 text-red-500'
                  : 'bg-yellow-500/20 text-yellow-500'
              }`}
            >
              {generation.status}
            </span>

            {/* Actions */}
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {generation.status === 'completed' && (
                <>
                  <button
                    onClick={() => onPlay?.(generation)}
                    className="p-2 text-zinc-400 hover:text-white hover:bg-[#2a2a2a] rounded-lg transition-colors"
                    title="Play"
                  >
                    <PlayIcon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      onDownload?.(generation);
                      toast.success('Download started');
                    }}
                    className="p-2 text-zinc-400 hover:text-white hover:bg-[#2a2a2a] rounded-lg transition-colors"
                    title="Download"
                  >
                    <ArrowDownTrayIcon className="w-4 h-4" />
                  </button>
                </>
              )}
              <button
                onClick={() => onDelete?.(generation)}
                className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                title="Delete"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
