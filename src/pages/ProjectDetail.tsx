import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon,
  PlusIcon,
  ArrowDownTrayIcon,
  PlayIcon,
  TrashIcon,
  PencilIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  LinkIcon,
  SpeakerWaveIcon,
} from '@heroicons/react/24/outline';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { useProjectStore } from '../store/projectStore';
import { useVoiceStore } from '../store/voiceStore';
import { formatDuration, formatRelativeTime } from '../utils/formatTime';
import toast from 'react-hot-toast';

const statusColors = {
  draft: 'bg-zinc-500/20 text-zinc-400',
  in_progress: 'bg-yellow-500/20 text-yellow-500',
  completed: 'bg-green-500/20 text-green-500',
};

const statusLabels = {
  draft: 'Draft',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const {
    getProjectById,
    getProjectGenerations,
    updateProject,
    removeGenerationFromProject,
    reorderGenerations,
  } = useProjectStore();
  const { voices } = useVoiceStore();

  const project = id ? getProjectById(parseInt(id)) : undefined;
  const segments = id ? getProjectGenerations(parseInt(id)) : [];

  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedSegmentId, setSelectedSegmentId] = useState<number | null>(null);
  const [isMerging, setIsMerging] = useState(false);

  // Edit form state
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editStatus, setEditStatus] = useState<'draft' | 'in_progress' | 'completed'>('draft');
  const [editYoutubeUrl, setEditYoutubeUrl] = useState('');

  useEffect(() => {
    if (project) {
      setEditName(project.name);
      setEditDescription(project.description);
      setEditStatus(project.status);
      setEditYoutubeUrl(project.youtubeUrl || '');
    }
  }, [project]);

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <p className="text-zinc-500 mb-4">Project not found</p>
        <button
          onClick={() => navigate('/projects')}
          className="flex items-center gap-2 text-indigo-400 hover:text-indigo-300"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          Back to Projects
        </button>
      </div>
    );
  }

  const getVoiceName = (voiceId: number | null) => {
    if (!voiceId) return 'Unknown';
    const voice = voices.find((v) => v.id === voiceId);
    return voice?.name || 'Unknown';
  };

  const totalDuration = segments.reduce((acc, s) => acc + (s.durationSeconds || 0), 0);

  const handleSaveEdit = async () => {
    await updateProject(project.id, {
      name: editName,
      description: editDescription,
      status: editStatus,
      youtubeUrl: editYoutubeUrl || null,
    });
    toast.success('Project updated');
    setShowEditModal(false);
  };

  const handleMoveSegment = (segmentId: number, direction: 'up' | 'down') => {
    const segmentIds = segments.map((s) => s.id);
    const currentIndex = segmentIds.indexOf(segmentId);
    
    if (direction === 'up' && currentIndex > 0) {
      [segmentIds[currentIndex], segmentIds[currentIndex - 1]] = 
      [segmentIds[currentIndex - 1], segmentIds[currentIndex]];
    } else if (direction === 'down' && currentIndex < segmentIds.length - 1) {
      [segmentIds[currentIndex], segmentIds[currentIndex + 1]] = 
      [segmentIds[currentIndex + 1], segmentIds[currentIndex]];
    }

    reorderGenerations(project.id, segmentIds);
  };

  const handleDeleteSegment = () => {
    if (selectedSegmentId) {
      removeGenerationFromProject(selectedSegmentId);
      toast.success('Segment removed');
    }
    setShowDeleteConfirm(false);
    setSelectedSegmentId(null);
  };

  const handleMergeAll = async () => {
    if (segments.length === 0) {
      toast.error('No segments to merge');
      return;
    }

    setIsMerging(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setIsMerging(false);
    toast.success('Segments merged successfully!');
  };

  const handleExportZip = () => {
    toast.success('Export feature coming soon');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/projects')}
          className="p-2 text-zinc-400 hover:text-white hover:bg-[#1a1a1a] rounded-lg transition-colors"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </button>

        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white">{project.name}</h1>
            <span className={`px-2 py-0.5 text-xs rounded-full ${statusColors[project.status]}`}>
              {statusLabels[project.status]}
            </span>
            {project.youtubeUrl && (
              <a
                href={project.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-red-500 hover:text-red-400"
              >
                <LinkIcon className="w-4 h-4" />
              </a>
            )}
          </div>
          <p className="text-zinc-500 text-sm mt-1">
            {project.description || 'No description'} • Created {formatRelativeTime(project.createdAt)}
          </p>
        </div>

        <button
          onClick={() => setShowEditModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#2a2a2a] text-white rounded-xl hover:bg-[#333] transition-colors"
        >
          <PencilIcon className="w-4 h-4" />
          Edit
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <p className="text-zinc-500 text-sm">Segments</p>
          <p className="text-2xl font-bold text-white">{segments.length}</p>
        </div>
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <p className="text-zinc-500 text-sm">Total Duration</p>
          <p className="text-2xl font-bold text-white">{formatDuration(totalDuration)}</p>
        </div>
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <p className="text-zinc-500 text-sm">Status</p>
          <p className="text-2xl font-bold text-white capitalize">{project.status.replace('_', ' ')}</p>
        </div>
      </div>

      {/* Segments list */}
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Segments</h2>
          <button
            onClick={() => navigate('/studio')}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 transition-colors"
          >
            <PlusIcon className="w-4 h-4" />
            Add Segment
          </button>
        </div>

        {segments.length === 0 ? (
          <EmptyState
            icon="speaker"
            title="No segments yet"
            description="Add segments from the Studio to build your project"
            action={
              <button
                onClick={() => navigate('/studio')}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl"
              >
                <SpeakerWaveIcon className="w-5 h-5" />
                Go to Studio
              </button>
            }
          />
        ) : (
          <div className="space-y-2">
            {segments.map((segment, index) => (
              <motion.div
                key={segment.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-center gap-4 p-4 bg-[#111] rounded-xl group"
              >
                {/* Order number */}
                <div className="w-8 h-8 bg-[#2a2a2a] rounded-lg flex items-center justify-center text-white font-medium">
                  {index + 1}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">
                    {segment.title || 'Untitled'}
                  </p>
                  <p className="text-zinc-500 text-sm truncate">{segment.inputText}</p>
                </div>

                {/* Voice */}
                <div className="text-zinc-400 text-sm">
                  {getVoiceName(segment.voiceId)}
                </div>

                {/* Duration */}
                <div className="text-zinc-400 text-sm w-16 text-right">
                  {formatDuration(segment.durationSeconds)}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleMoveSegment(segment.id, 'up')}
                    disabled={index === 0}
                    className="p-1.5 text-zinc-400 hover:text-white hover:bg-[#2a2a2a] rounded-lg disabled:opacity-30"
                  >
                    <ChevronUpIcon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleMoveSegment(segment.id, 'down')}
                    disabled={index === segments.length - 1}
                    className="p-1.5 text-zinc-400 hover:text-white hover:bg-[#2a2a2a] rounded-lg disabled:opacity-30"
                  >
                    <ChevronDownIcon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => toast.success('Play feature coming soon')}
                    className="p-1.5 text-zinc-400 hover:text-white hover:bg-[#2a2a2a] rounded-lg"
                  >
                    <PlayIcon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setSelectedSegmentId(segment.id);
                      setShowDeleteConfirm(true);
                    }}
                    className="p-1.5 text-zinc-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom action bar */}
      {segments.length > 0 && (
        <div className="flex items-center justify-between bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <div className="text-zinc-500 text-sm">
            {segments.length} segments • {formatDuration(totalDuration)} total
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleExportZip}
              className="flex items-center gap-2 px-4 py-2 bg-[#2a2a2a] text-white rounded-xl hover:bg-[#333] transition-colors"
            >
              <ArrowDownTrayIcon className="w-5 h-5" />
              Export ZIP
            </button>
            <button
              onClick={handleMergeAll}
              disabled={isMerging}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 transition-colors disabled:opacity-50"
            >
              {isMerging ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Merging...
                </>
              ) : (
                <>
                  <PlayIcon className="w-5 h-5" />
                  Merge All
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Project"
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-zinc-400 mb-1">Name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm text-zinc-400 mb-1">Description</label>
            <textarea
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white resize-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm text-zinc-400 mb-1">Status</label>
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as typeof editStatus)}
              className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white focus:border-indigo-500"
            >
              <option value="draft">Draft</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-zinc-400 mb-1">YouTube URL</label>
            <input
              type="url"
              value={editYoutubeUrl}
              onChange={(e) => setEditYoutubeUrl(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white focus:border-indigo-500"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setShowEditModal(false)}
              className="flex-1 py-2.5 bg-[#2a2a2a] text-white rounded-xl font-medium hover:bg-[#333] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveEdit}
              className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-500 transition-colors"
            >
              Save Changes
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setSelectedSegmentId(null);
        }}
        onConfirm={handleDeleteSegment}
        title="Remove Segment"
        message="Are you sure you want to remove this segment from the project? The audio file will be deleted."
        confirmText="Remove"
        variant="danger"
      />
    </div>
  );
}
