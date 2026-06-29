import { ReactNode } from 'react';
import {
  FolderIcon,
  MicrophoneIcon,
  DocumentTextIcon,
  ClockIcon,
  SpeakerWaveIcon,
} from '@heroicons/react/24/outline';

interface EmptyStateProps {
  icon?: 'folder' | 'mic' | 'document' | 'clock' | 'speaker';
  title: string;
  description: string;
  action?: ReactNode;
}

const icons = {
  folder: FolderIcon,
  mic: MicrophoneIcon,
  document: DocumentTextIcon,
  clock: ClockIcon,
  speaker: SpeakerWaveIcon,
};

export function EmptyState({
  icon = 'folder',
  title,
  description,
  action,
}: EmptyStateProps) {
  const IconComponent = icons[icon];

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-16 h-16 bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl flex items-center justify-center mb-4">
        <IconComponent className="w-8 h-8 text-zinc-500" />
      </div>
      <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
      <p className="text-zinc-500 text-sm max-w-sm mb-6">{description}</p>
      {action}
    </div>
  );
}
