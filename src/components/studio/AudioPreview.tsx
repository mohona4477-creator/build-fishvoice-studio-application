import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  PlayIcon,
  PauseIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  FolderPlusIcon,
  TrashIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/solid';
import { useStudioStore } from '../../store/studioStore';
import { formatAudioTime, formatDuration } from '../../utils/formatTime';
import { Modal } from '../common/Modal';
import { useProjectStore } from '../../store/projectStore';
import toast from 'react-hot-toast';

export function AudioPreview() {
  const { generatedAudio, clearGeneratedAudio, startGeneration, selectedVoice } = useStudioStore();
  const { projects } = useProjectStore();
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, _setCurrentTime] = useState(0);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);

  if (!generatedAudio) return null;

  const progress = generatedAudio.duration > 0 
    ? (currentTime / generatedAudio.duration) * 100 
    : 0;

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
    // In a real implementation, this would control actual audio playback
  };

  const handleDownload = () => {
    // In a real implementation, this would download the actual audio file
    toast.success('Download started');
  };

  const handleRegenerate = async () => {
    clearGeneratedAudio();
    try {
      await startGeneration();
      toast.success('Audio regenerated successfully!');
    } catch (error) {
      toast.error('Generation failed');
    }
  };

  const handleAddToProject = () => {
    if (selectedProjectId) {
      toast.success('Added to project');
      setShowProjectModal(false);
      setSelectedProjectId(null);
    }
  };

  const handleDelete = () => {
    if (window.confirm('Delete this generated audio?')) {
      clearGeneratedAudio();
      toast.success('Audio deleted');
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 space-y-4"
      >
        {/* Success header */}
        <div className="flex items-center gap-2 text-green-500">
          <CheckCircleIcon className="w-5 h-5" />
          <span className="font-medium">Generation Complete!</span>
        </div>

        {/* Waveform visualization (simplified) */}
        <div className="relative h-20 bg-[#111] rounded-lg overflow-hidden">
          {/* Fake waveform bars */}
          <div className="absolute inset-0 flex items-center justify-around px-2">
            {Array.from({ length: 50 }).map((_, i) => {
              const height = Math.random() * 60 + 20;
              const isPlayed = (i / 50) * 100 < progress;
              return (
                <div
                  key={i}
                  className={`w-1 rounded-full transition-colors ${
                    isPlayed ? 'bg-indigo-500' : 'bg-zinc-700'
                  }`}
                  style={{ height: `${height}%` }}
                />
              );
            })}
          </div>

          {/* Progress overlay */}
          <div
            className="absolute inset-y-0 left-0 bg-indigo-500/10 pointer-events-none"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Playback controls */}
        <div className="flex items-center gap-4">
          {/* Play/Pause button */}
          <button
            onClick={handlePlayPause}
            className="w-12 h-12 flex items-center justify-center rounded-full bg-indigo-600 hover:bg-indigo-500 text-white transition-all hover:scale-105"
          >
            {isPlaying ? (
              <PauseIcon className="w-6 h-6" />
            ) : (
              <PlayIcon className="w-6 h-6 ml-0.5" />
            )}
          </button>

          {/* Time and progress */}
          <div className="flex-1">
            <div className="h-2 bg-[#2a2a2a] rounded-full overflow-hidden cursor-pointer">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex justify-between mt-1 text-xs text-zinc-500">
              <span>{formatAudioTime(currentTime)}</span>
              <span>{formatAudioTime(generatedAudio.duration)}</span>
            </div>
          </div>

          {/* Format badge */}
          <span className="px-2 py-1 text-xs bg-[#2a2a2a] text-zinc-400 rounded-lg uppercase">
            {generatedAudio.format}
          </span>
        </div>

        {/* Info */}
        <div className="flex items-center justify-between text-sm text-zinc-500">
          <span>Duration: {formatDuration(generatedAudio.duration)}</span>
          <span>Voice: {selectedVoice?.name || 'Unknown'}</span>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 flex-1 justify-center py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium transition-colors"
          >
            <ArrowDownTrayIcon className="w-5 h-5" />
            Download
          </button>

          <button
            onClick={() => setShowProjectModal(true)}
            className="flex items-center gap-2 flex-1 justify-center py-2.5 bg-[#2a2a2a] hover:bg-[#333] text-white rounded-xl font-medium transition-colors"
          >
            <FolderPlusIcon className="w-5 h-5" />
            Add to Project
          </button>

          <button
            onClick={handleRegenerate}
            className="p-2.5 bg-[#2a2a2a] hover:bg-[#333] text-zinc-400 hover:text-white rounded-xl transition-colors"
            title="Regenerate"
          >
            <ArrowPathIcon className="w-5 h-5" />
          </button>

          <button
            onClick={handleDelete}
            className="p-2.5 bg-[#2a2a2a] hover:bg-red-500/20 text-zinc-400 hover:text-red-500 rounded-xl transition-colors"
            title="Delete"
          >
            <TrashIcon className="w-5 h-5" />
          </button>
        </div>
      </motion.div>

      {/* Add to Project Modal */}
      <Modal
        isOpen={showProjectModal}
        onClose={() => setShowProjectModal(false)}
        title="Add to Project"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-zinc-400 text-sm">
            Select a project to add this audio to:
          </p>

          {/* Project list */}
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {projects.length === 0 ? (
              <div className="text-center py-8 text-zinc-500">
                No projects yet. Create one first.
              </div>
            ) : (
              projects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => setSelectedProjectId(project.id)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl transition-colors ${
                    selectedProjectId === project.id
                      ? 'bg-indigo-600/20 border border-indigo-500'
                      : 'bg-[#111] border border-[#2a2a2a] hover:border-indigo-500/50'
                  }`}
                >
                  <div className="text-left">
                    <p className="text-white font-medium">{project.name}</p>
                    <p className="text-zinc-500 text-sm">
                      {project.segmentCount} segments
                    </p>
                  </div>
                  {selectedProjectId === project.id && (
                    <CheckCircleIcon className="w-5 h-5 text-indigo-500" />
                  )}
                </button>
              ))
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setShowProjectModal(false)}
              className="flex-1 py-2.5 bg-[#2a2a2a] text-white rounded-xl font-medium hover:bg-[#333] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleAddToProject}
              disabled={!selectedProjectId}
              className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Add to Project
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
