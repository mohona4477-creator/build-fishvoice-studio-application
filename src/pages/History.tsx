import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  ArrowDownTrayIcon,
  TrashIcon,
  PlayIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { useProjectStore } from '../store/projectStore';
import { useVoiceStore } from '../store/voiceStore';
import { formatDuration, formatRelativeTime } from '../utils/formatTime';
import { formatFileSize } from '../utils/formatFileSize';
import toast from 'react-hot-toast';

const statusColors = {
  pending: 'bg-zinc-500/20 text-zinc-400',
  processing: 'bg-yellow-500/20 text-yellow-500',
  completed: 'bg-green-500/20 text-green-500',
  failed: 'bg-red-500/20 text-red-500',
};

type SortField = 'createdAt' | 'durationSeconds' | 'fileSizeBytes';
type SortOrder = 'asc' | 'desc';

export function History() {
  const { generations, projects, removeGenerationFromProject } = useProjectStore();
  const { voices } = useVoiceStore();

  // UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [expandedRow, setExpandedRow] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [formatFilter, setFormatFilter] = useState<string>('all');
  const [voiceFilter, setVoiceFilter] = useState<number | null>(null);
  const [projectFilter, setProjectFilter] = useState<number | null>(null);
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  // Helper functions
  const getVoiceName = (voiceId: number | null) => {
    if (!voiceId) return 'Unknown';
    const voice = voices.find((v) => v.id === voiceId);
    return voice?.name || 'Unknown';
  };

  const getProjectName = (projectId: number | null) => {
    if (!projectId) return 'Standalone';
    const project = projects.find((p) => p.id === projectId);
    return project?.name || 'Unknown';
  };

  // Filter and sort generations
  const filteredGenerations = useMemo(() => {
    let filtered = [...generations];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (g) =>
          g.title.toLowerCase().includes(query) ||
          g.inputText.toLowerCase().includes(query)
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter((g) => g.status === statusFilter);
    }

    // Format filter
    if (formatFilter !== 'all') {
      filtered = filtered.filter((g) => g.outputFormat === formatFilter);
    }

    // Voice filter
    if (voiceFilter !== null) {
      filtered = filtered.filter((g) => g.voiceId === voiceFilter);
    }

    // Project filter
    if (projectFilter !== null) {
      filtered = filtered.filter((g) => g.projectId === projectFilter);
    }

    // Sort
    filtered.sort((a, b) => {
      let comparison = 0;
      if (sortField === 'createdAt') {
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      } else if (sortField === 'durationSeconds') {
        comparison = (a.durationSeconds || 0) - (b.durationSeconds || 0);
      } else if (sortField === 'fileSizeBytes') {
        comparison = (a.fileSizeBytes || 0) - (b.fileSizeBytes || 0);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [generations, searchQuery, statusFilter, formatFilter, voiceFilter, projectFilter, sortField, sortOrder]);

  // Pagination
  const totalPages = Math.ceil(filteredGenerations.length / itemsPerPage);
  const paginatedGenerations = filteredGenerations.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Stats
  const totalDuration = filteredGenerations.reduce((acc, g) => acc + (g.durationSeconds || 0), 0);
  const totalSize = filteredGenerations.reduce((acc, g) => acc + (g.fileSizeBytes || 0), 0);

  // Handle selection
  const toggleSelect = (id: number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === paginatedGenerations.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paginatedGenerations.map((g) => g.id)));
    }
  };

  const handleBulkDelete = async () => {
    // Delete all selected
    for (const id of selectedIds) {
      removeGenerationFromProject(id);
    }
    toast.success(`Deleted ${selectedIds.size} generations`);
    setSelectedIds(new Set());
    setShowDeleteConfirm(false);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setFormatFilter('all');
    setVoiceFilter(null);
    setProjectFilter(null);
    setCurrentPage(1);
  };

  const hasActiveFilters = statusFilter !== 'all' || formatFilter !== 'all' || voiceFilter !== null || projectFilter !== null;

  return (
    <div className="space-y-6">
      {/* Search and filters bar */}
      <div className="flex flex-col md:flex-row md:items-center gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title or text..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl text-white placeholder-zinc-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Filter toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-colors ${
            showFilters || hasActiveFilters
              ? 'bg-indigo-600 text-white'
              : 'bg-[#1a1a1a] text-zinc-400 border border-[#2a2a2a]'
          }`}
        >
          <FunnelIcon className="w-5 h-5" />
          Filters
          {hasActiveFilters && (
            <span className="ml-1 px-1.5 py-0.5 text-xs bg-white/20 rounded">Active</span>
          )}
        </button>
      </div>

      {/* Expandable filters */}
      {showFilters && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 bg-[#111] border border-[#2a2a2a] rounded-lg text-white focus:border-indigo-500"
              >
                <option value="all">All</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
                <option value="processing">Processing</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-zinc-400 mb-1">Format</label>
              <select
                value={formatFilter}
                onChange={(e) => setFormatFilter(e.target.value)}
                className="w-full px-3 py-2 bg-[#111] border border-[#2a2a2a] rounded-lg text-white focus:border-indigo-500"
              >
                <option value="all">All</option>
                <option value="wav">WAV</option>
                <option value="mp3">MP3</option>
                <option value="flac">FLAC</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-zinc-400 mb-1">Voice</label>
              <select
                value={voiceFilter || ''}
                onChange={(e) => setVoiceFilter(e.target.value ? parseInt(e.target.value) : null)}
                className="w-full px-3 py-2 bg-[#111] border border-[#2a2a2a] rounded-lg text-white focus:border-indigo-500"
              >
                <option value="">All voices</option>
                {voices.map((voice) => (
                  <option key={voice.id} value={voice.id}>
                    {voice.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm text-zinc-400 mb-1">Project</label>
              <select
                value={projectFilter || ''}
                onChange={(e) => setProjectFilter(e.target.value ? parseInt(e.target.value) : null)}
                className="w-full px-3 py-2 bg-[#111] border border-[#2a2a2a] rounded-lg text-white focus:border-indigo-500"
              >
                <option value="">All projects</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="mt-4 text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              Clear all filters
            </button>
          )}
        </motion.div>
      )}

      {/* Bulk actions */}
      {selectedIds.size > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between bg-indigo-600/20 border border-indigo-500/50 rounded-xl p-3"
        >
          <span className="text-indigo-400 font-medium">
            {selectedIds.size} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => toast.success('Download feature coming soon')}
              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-[#1a1a1a] text-white rounded-lg hover:bg-[#2a2a2a] transition-colors"
            >
              <ArrowDownTrayIcon className="w-4 h-4" />
              Download ZIP
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-red-600 text-white rounded-lg hover:bg-red-500 transition-colors"
            >
              <TrashIcon className="w-4 h-4" />
              Delete
            </button>
            <button
              onClick={() => setSelectedIds(new Set())}
              className="p-1.5 text-zinc-400 hover:text-white transition-colors"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </motion.div>
      )}

      {/* Stats summary */}
      <div className="flex items-center justify-between text-sm text-zinc-500">
        <span>
          Showing {(currentPage - 1) * itemsPerPage + 1}-
          {Math.min(currentPage * itemsPerPage, filteredGenerations.length)} of{' '}
          {filteredGenerations.length} results
        </span>
        <div className="flex items-center gap-4">
          <span>Total duration: {formatDuration(totalDuration)}</span>
          <span>Total size: {formatFileSize(totalSize)}</span>
        </div>
      </div>

      {/* Table */}
      {filteredGenerations.length === 0 ? (
        <EmptyState
          icon="clock"
          title="No generations found"
          description={hasActiveFilters ? 'Try adjusting your filters' : 'Start generating speech in the Studio!'}
        />
      ) : (
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-[#111] border-b border-[#2a2a2a] text-sm text-zinc-400">
            <div className="col-span-1 flex items-center">
              <input
                type="checkbox"
                checked={selectedIds.size === paginatedGenerations.length && paginatedGenerations.length > 0}
                onChange={toggleSelectAll}
                className="rounded border-zinc-600 bg-transparent text-indigo-500 focus:ring-indigo-500"
              />
            </div>
            <div className="col-span-3">Title</div>
            <div className="col-span-2">Voice</div>
            <div
              className="col-span-1 cursor-pointer hover:text-white flex items-center gap-1"
              onClick={() => handleSort('durationSeconds')}
            >
              Duration
              {sortField === 'durationSeconds' && (
                sortOrder === 'asc' ? <ChevronUpIcon className="w-3 h-3" /> : <ChevronDownIcon className="w-3 h-3" />
              )}
            </div>
            <div
              className="col-span-1 cursor-pointer hover:text-white flex items-center gap-1"
              onClick={() => handleSort('fileSizeBytes')}
            >
              Size
              {sortField === 'fileSizeBytes' && (
                sortOrder === 'asc' ? <ChevronUpIcon className="w-3 h-3" /> : <ChevronDownIcon className="w-3 h-3" />
              )}
            </div>
            <div className="col-span-1">Format</div>
            <div
              className="col-span-2 cursor-pointer hover:text-white flex items-center gap-1"
              onClick={() => handleSort('createdAt')}
            >
              Date
              {sortField === 'createdAt' && (
                sortOrder === 'asc' ? <ChevronUpIcon className="w-3 h-3" /> : <ChevronDownIcon className="w-3 h-3" />
              )}
            </div>
            <div className="col-span-1">Status</div>
          </div>

          {/* Rows */}
          {paginatedGenerations.map((generation) => (
            <div key={generation.id}>
              {/* Main row */}
              <div
                className={`grid grid-cols-12 gap-4 px-4 py-3 items-center hover:bg-[#151515] cursor-pointer transition-colors ${
                  expandedRow === generation.id ? 'bg-[#151515]' : ''
                }`}
                onClick={() => setExpandedRow(expandedRow === generation.id ? null : generation.id)}
              >
                <div className="col-span-1" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selectedIds.has(generation.id)}
                    onChange={() => toggleSelect(generation.id)}
                    className="rounded border-zinc-600 bg-transparent text-indigo-500 focus:ring-indigo-500"
                  />
                </div>
                <div className="col-span-3 text-white font-medium truncate">
                  {generation.title || 'Untitled'}
                </div>
                <div className="col-span-2 text-zinc-400 truncate">
                  {getVoiceName(generation.voiceId)}
                </div>
                <div className="col-span-1 text-zinc-400">
                  {formatDuration(generation.durationSeconds)}
                </div>
                <div className="col-span-1 text-zinc-400">
                  {formatFileSize(generation.fileSizeBytes)}
                </div>
                <div className="col-span-1">
                  <span className="px-2 py-0.5 text-xs bg-[#2a2a2a] text-zinc-400 rounded uppercase">
                    {generation.outputFormat}
                  </span>
                </div>
                <div className="col-span-2 text-zinc-500 text-sm">
                  {formatRelativeTime(generation.createdAt)}
                </div>
                <div className="col-span-1">
                  <span className={`px-2 py-0.5 text-xs rounded-full ${statusColors[generation.status]}`}>
                    {generation.status}
                  </span>
                </div>
              </div>

              {/* Expanded content */}
              {expandedRow === generation.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="px-4 py-4 bg-[#111] border-t border-[#2a2a2a]"
                >
                  <div className="grid grid-cols-2 gap-6">
                    {/* Text preview */}
                    <div>
                      <h4 className="text-sm text-zinc-400 mb-2">Input Text</h4>
                      <p className="text-white text-sm whitespace-pre-wrap bg-[#0a0a0a] p-3 rounded-lg max-h-40 overflow-y-auto">
                        {generation.inputText}
                      </p>
                    </div>

                    {/* Details */}
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-zinc-500">Project:</span>
                          <span className="text-white ml-2">{getProjectName(generation.projectId)}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500">Speed:</span>
                          <span className="text-white ml-2">{generation.speed}x</span>
                        </div>
                        <div>
                          <span className="text-zinc-500">Temperature:</span>
                          <span className="text-white ml-2">{generation.temperature}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500">Processing time:</span>
                          <span className="text-white ml-2">{generation.processingTimeSeconds?.toFixed(1)}s</span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 pt-2">
                        {generation.status === 'completed' && (
                          <>
                            <button
                              onClick={() => toast.success('Play feature coming soon')}
                              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 transition-colors"
                            >
                              <PlayIcon className="w-4 h-4" />
                              Play
                            </button>
                            <button
                              onClick={() => toast.success('Download started')}
                              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-[#2a2a2a] text-white rounded-lg hover:bg-[#333] transition-colors"
                            >
                              <ArrowDownTrayIcon className="w-4 h-4" />
                              Download
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => {
                            removeGenerationFromProject(generation.id);
                            toast.success('Generation deleted');
                            setExpandedRow(null);
                          }}
                          className="flex items-center gap-2 px-3 py-1.5 text-sm bg-red-500/20 text-red-500 rounded-lg hover:bg-red-500/30 transition-colors"
                        >
                          <TrashIcon className="w-4 h-4" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="px-3 py-1.5 bg-[#1a1a1a] text-white rounded-lg hover:bg-[#2a2a2a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            let page;
            if (totalPages <= 5) {
              page = i + 1;
            } else if (currentPage <= 3) {
              page = i + 1;
            } else if (currentPage >= totalPages - 2) {
              page = totalPages - 4 + i;
            } else {
              page = currentPage - 2 + i;
            }
            return (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                  currentPage === page
                    ? 'bg-indigo-600 text-white'
                    : 'bg-[#1a1a1a] text-zinc-400 hover:bg-[#2a2a2a] hover:text-white'
                }`}
              >
                {page}
              </button>
            );
          })}

          <button
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="px-3 py-1.5 bg-[#1a1a1a] text-white rounded-lg hover:bg-[#2a2a2a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}

      {/* Bulk delete confirmation */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleBulkDelete}
        title="Delete Selected"
        message={`Are you sure you want to delete ${selectedIds.size} generations? This action cannot be undone.`}
        confirmText="Delete All"
        variant="danger"
      />
    </div>
  );
}
