import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  FolderIcon,
  EllipsisVerticalIcon,
  PlayIcon,
  ArrowDownTrayIcon,
  TrashIcon,
  PencilIcon,
  LinkIcon,
} from '@heroicons/react/24/outline';
import { Menu, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { Skeleton } from '../components/common/Loader';
import { useProjectStore } from '../store/projectStore';
import { useVoiceStore } from '../store/voiceStore';
import { Project } from '../types';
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

export function Projects() {
  const navigate = useNavigate();
  const { projects, isLoading, fetchProjects, createProject, deleteProject } = useProjectStore();
  const { voices } = useVoiceStore();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Form state
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDescription, setNewProjectDescription] = useState('');
  const [newProjectYoutubeUrl, setNewProjectYoutubeUrl] = useState('');
  const [newProjectVoiceId, setNewProjectVoiceId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // Filter projects
  const filteredProjects = projects.filter((project) => {
    const matchesSearch =
      project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || project.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreateProject = async () => {
    if (!newProjectName.trim()) {
      toast.error('Please enter a project name');
      return;
    }

    setIsCreating(true);

    try {
      const project = await createProject({
        name: newProjectName,
        description: newProjectDescription,
        youtubeUrl: newProjectYoutubeUrl || null,
        defaultVoiceId: newProjectVoiceId,
        status: 'draft',
      });

      toast.success('Project created!');
      setShowCreateModal(false);
      resetForm();
      navigate(`/projects/${project.id}`);
    } catch (error) {
      toast.error('Failed to create project');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!selectedProject) return;

    const success = await deleteProject(selectedProject.id);
    if (success) {
      toast.success('Project deleted');
    } else {
      toast.error('Failed to delete project');
    }
    setShowDeleteConfirm(false);
    setSelectedProject(null);
  };

  const resetForm = () => {
    setNewProjectName('');
    setNewProjectDescription('');
    setNewProjectYoutubeUrl('');
    setNewProjectVoiceId(null);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl text-white placeholder-zinc-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Status filter */}
        <div className="flex items-center gap-2">
          {['all', 'draft', 'in_progress', 'completed'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                statusFilter === status
                  ? 'bg-indigo-600 text-white'
                  : 'bg-[#1a1a1a] text-zinc-400 border border-[#2a2a2a] hover:border-zinc-500'
              }`}
            >
              {status === 'all' ? 'All' : statusLabels[status as keyof typeof statusLabels]}
            </button>
          ))}
        </div>

        {/* Create button */}
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium transition-colors"
        >
          <PlusIcon className="w-5 h-5" />
          New Project
        </button>
      </div>

      {/* Projects grid */}
      {filteredProjects.length === 0 ? (
        <EmptyState
          icon="folder"
          title="No projects found"
          description={
            searchQuery || statusFilter !== 'all'
              ? 'Try adjusting your filters'
              : 'Create your first project to organize your audio content'
          }
          action={
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-colors"
            >
              <PlusIcon className="w-5 h-5" />
              Create Project
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((project, index) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => navigate(`/projects/${project.id}`)}
              className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 cursor-pointer hover:border-indigo-500/50 transition-colors group"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-500/20 rounded-lg flex items-center justify-center">
                    <FolderIcon className="w-5 h-5 text-indigo-500" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold group-hover:text-indigo-400 transition-colors">
                      {project.name}
                    </h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[project.status]}`}>
                      {statusLabels[project.status]}
                    </span>
                  </div>
                </div>

                {/* Menu */}
                <Menu as="div" className="relative">
                  <Menu.Button
                    onClick={(e) => e.stopPropagation()}
                    className="p-1.5 text-zinc-500 hover:text-white hover:bg-[#2a2a2a] rounded-lg transition-colors opacity-0 group-hover:opacity-100"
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
                    <Menu.Items className="absolute right-0 top-full mt-1 w-40 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl shadow-xl overflow-hidden z-10">
                      <Menu.Item>
                        {({ active }) => (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/projects/${project.id}`);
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
                              toast.success('Merge feature coming soon');
                            }}
                            className={`flex items-center gap-2 w-full px-3 py-2 text-sm ${
                              active ? 'bg-[#2a2a2a] text-white' : 'text-zinc-400'
                            }`}
                          >
                            <PlayIcon className="w-4 h-4" />
                            Merge All
                          </button>
                        )}
                      </Menu.Item>
                      <Menu.Item>
                        {({ active }) => (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toast.success('Export feature coming soon');
                            }}
                            className={`flex items-center gap-2 w-full px-3 py-2 text-sm ${
                              active ? 'bg-[#2a2a2a] text-white' : 'text-zinc-400'
                            }`}
                          >
                            <ArrowDownTrayIcon className="w-4 h-4" />
                            Export ZIP
                          </button>
                        )}
                      </Menu.Item>
                      <Menu.Item>
                        {({ active }) => (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedProject(project);
                              setShowDeleteConfirm(true);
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
                    </Menu.Items>
                  </Transition>
                </Menu>
              </div>

              {/* Description */}
              <p className="text-zinc-500 text-sm line-clamp-2 mb-4">
                {project.description || 'No description'}
              </p>

              {/* Stats */}
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-4 text-zinc-500">
                  <span>{project.segmentCount || 0} segments</span>
                  <span>{formatDuration(project.totalDuration || 0)}</span>
                </div>
                {project.youtubeUrl && (
                  <LinkIcon className="w-4 h-4 text-red-500" />
                )}
              </div>

              {/* Footer */}
              <div className="mt-3 pt-3 border-t border-[#2a2a2a] text-xs text-zinc-600">
                Created {formatRelativeTime(project.createdAt)}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Create Project Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          resetForm();
        }}
        title="Create New Project"
        size="md"
      >
        <div className="space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm text-zinc-400 mb-1">Project Name *</label>
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="e.g., Tutorial Series"
              className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white placeholder-zinc-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm text-zinc-400 mb-1">Description</label>
            <textarea
              value={newProjectDescription}
              onChange={(e) => setNewProjectDescription(e.target.value)}
              placeholder="Describe your project..."
              rows={3}
              className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white placeholder-zinc-600 resize-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* YouTube URL */}
          <div>
            <label className="block text-sm text-zinc-400 mb-1">YouTube URL (optional)</label>
            <input
              type="url"
              value={newProjectYoutubeUrl}
              onChange={(e) => setNewProjectYoutubeUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
              className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white placeholder-zinc-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Default Voice */}
          <div>
            <label className="block text-sm text-zinc-400 mb-1">Default Voice</label>
            <select
              value={newProjectVoiceId || ''}
              onChange={(e) => setNewProjectVoiceId(e.target.value ? parseInt(e.target.value) : null)}
              className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white focus:border-indigo-500"
            >
              <option value="">Select a voice</option>
              {voices.map((voice) => (
                <option key={voice.id} value={voice.id}>
                  {voice.name}
                </option>
              ))}
            </select>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => {
                setShowCreateModal(false);
                resetForm();
              }}
              className="flex-1 py-2.5 bg-[#2a2a2a] text-white rounded-xl font-medium hover:bg-[#333] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateProject}
              disabled={isCreating || !newProjectName.trim()}
              className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isCreating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Project'
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setSelectedProject(null);
        }}
        onConfirm={handleDeleteProject}
        title="Delete Project"
        message={`Are you sure you want to delete "${selectedProject?.name}"? All audio files in this project will be deleted. This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
