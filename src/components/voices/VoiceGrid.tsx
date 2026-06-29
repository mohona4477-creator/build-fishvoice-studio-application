import { Voice } from '../../types';
import { VoiceCard } from './VoiceCard';
import { CardSkeleton } from '../common/Loader';
import { EmptyState } from '../common/EmptyState';
import { PlusIcon } from '@heroicons/react/24/outline';

interface VoiceGridProps {
  voices: Voice[];
  selectedVoice?: Voice | null;
  isLoading?: boolean;
  onSelect?: (voice: Voice) => void;
  onEdit?: (voice: Voice) => void;
  onDelete?: (voice: Voice) => void;
  onTest?: (voice: Voice) => void;
  onToggleFavorite?: (voice: Voice) => void;
  onCreateNew?: () => void;
  showCreateCard?: boolean;
}

export function VoiceGrid({
  voices,
  selectedVoice,
  isLoading = false,
  onSelect,
  onEdit,
  onDelete,
  onTest,
  onToggleFavorite,
  onCreateNew,
  showCreateCard = true,
}: VoiceGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (voices.length === 0 && !showCreateCard) {
    return (
      <EmptyState
        icon="mic"
        title="No voices found"
        description="Try adjusting your filters or create a new voice."
        action={
          onCreateNew && (
            <button
              onClick={onCreateNew}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-colors"
            >
              <PlusIcon className="w-5 h-5" />
              Create Voice
            </button>
          )
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {/* Create new voice card */}
      {showCreateCard && onCreateNew && (
        <button
          onClick={onCreateNew}
          className="border-2 border-dashed border-[#2a2a2a] hover:border-indigo-500 rounded-xl p-8 flex flex-col items-center justify-center gap-3 transition-colors group"
        >
          <div className="w-12 h-12 bg-indigo-500/20 rounded-full flex items-center justify-center group-hover:bg-indigo-500/30 transition-colors">
            <PlusIcon className="w-6 h-6 text-indigo-500" />
          </div>
          <span className="text-zinc-400 group-hover:text-white transition-colors font-medium">
            Create New Voice
          </span>
        </button>
      )}

      {/* Voice cards */}
      {voices.map((voice) => (
        <VoiceCard
          key={voice.id}
          voice={voice}
          isSelected={selectedVoice?.id === voice.id}
          onSelect={onSelect}
          onEdit={onEdit}
          onDelete={onDelete}
          onTest={onTest}
          onToggleFavorite={onToggleFavorite}
        />
      ))}
    </div>
  );
}
