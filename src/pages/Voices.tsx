import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import { VoiceGrid } from '../components/voices/VoiceGrid';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { FileUpload } from '../components/common/FileUpload';
import { useVoiceStore } from '../store/voiceStore';
import { useEngineStore } from '../store/engineStore';
import { Voice } from '../types';
import toast from 'react-hot-toast';

const languages = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
];

const avatarColors = [
  '#6366f1', '#ec4899', '#22c55e', '#f59e0b', '#8b5cf6',
  '#06b6d4', '#ef4444', '#14b8a6', '#f97316', '#84cc16',
];

export function Voices() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    voices,
    isLoading,
    fetchVoices,
    createVoice,
    deleteVoice,
    toggleFavorite,
    setSearchQuery,
    setFilters,
    getFilteredVoices,
    filters,
  } = useVoiceStore();

  const { isRunning } = useEngineStore();

  // UI state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<Voice | null>(null);
  const [createTab, setCreateTab] = useState<'upload' | 'record'>('upload');
  const [searchInput, setSearchInput] = useState('');

  // Form state
  const [newVoiceName, setNewVoiceName] = useState('');
  const [newVoiceDescription, setNewVoiceDescription] = useState('');
  const [newVoiceLanguage, setNewVoiceLanguage] = useState('en');
  const [newVoiceColor, setNewVoiceColor] = useState(avatarColors[0]);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Test voice state
  const [testText, setTestText] = useState('Hello, this is a test of my voice profile.');
  const [isTesting, setIsTesting] = useState(false);

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  useEffect(() => {
    fetchVoices();

    // Check for tab param
    const tab = searchParams.get('tab');
    if (tab === 'upload' || tab === 'record') {
      setShowCreateModal(true);
      setCreateTab(tab);
    }
  }, [fetchVoices, searchParams]);

  // Handle search
  useEffect(() => {
    const debounce = setTimeout(() => {
      setSearchQuery(searchInput);
    }, 300);
    return () => clearTimeout(debounce);
  }, [searchInput, setSearchQuery]);

  // Recording timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      setRecordingTime(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const filteredVoices = getFilteredVoices();

  const handleCreateVoice = async () => {
    if (!newVoiceName.trim()) {
      toast.error('Please enter a voice name');
      return;
    }

    if (createTab === 'upload' && !uploadedFile) {
      toast.error('Please upload an audio file');
      return;
    }

    setIsCreating(true);

    try {
      await createVoice({
        name: newVoiceName,
        description: newVoiceDescription,
        language: newVoiceLanguage,
        avatarColor: newVoiceColor,
        isPreset: false,
        isFavorite: false,
        referenceAudioPath: uploadedFile ? `/storage/voices/${uploadedFile.name}` : null,
        settings: null,
      });

      toast.success('Voice created successfully!');
      setShowCreateModal(false);
      resetCreateForm();
    } catch (error) {
      toast.error('Failed to create voice');
    } finally {
      setIsCreating(false);
    }
  };

  const resetCreateForm = () => {
    setNewVoiceName('');
    setNewVoiceDescription('');
    setNewVoiceLanguage('en');
    setNewVoiceColor(avatarColors[0]);
    setUploadedFile(null);
    setSearchParams({});
  };

  const handleDeleteVoice = async () => {
    if (!selectedVoice) return;

    const success = await deleteVoice(selectedVoice.id);
    if (success) {
      toast.success('Voice deleted');
    } else {
      toast.error('Failed to delete voice');
    }
    setShowDeleteConfirm(false);
    setSelectedVoice(null);
  };

  const handleTestVoice = async () => {
    if (!selectedVoice || !testText.trim()) return;

    if (!isRunning) {
      toast.error('Engine is offline. Please start the engine first.');
      return;
    }

    setIsTesting(true);

    try {
      // Simulate testing
      await new Promise((resolve) => setTimeout(resolve, 2000));
      toast.success('Voice test complete!');
    } catch (error) {
      toast.error('Voice test failed');
    } finally {
      setIsTesting(false);
    }
  };

  const handleToggleRecording = () => {
    if (isRecording) {
      // Stop recording
      setIsRecording(false);
      toast.success('Recording stopped');
    } else {
      // Start recording
      setIsRecording(true);
      toast.success('Recording started');
    }
  };

  const formatRecordingTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Header with search and filters */}
      <div className="flex flex-col md:flex-row md:items-center gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search voices..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl text-white placeholder-zinc-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilters({ favorites: !filters.favorites })}
            className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
              filters.favorites
                ? 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/50'
                : 'bg-[#1a1a1a] text-zinc-400 border border-[#2a2a2a] hover:border-zinc-500'
            }`}
          >
            ★ Favorites
          </button>

          <button
            onClick={() => setFilters({ presets: !filters.presets, custom: false })}
            className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
              filters.presets
                ? 'bg-purple-500/20 text-purple-500 border border-purple-500/50'
                : 'bg-[#1a1a1a] text-zinc-400 border border-[#2a2a2a] hover:border-zinc-500'
            }`}
          >
            Presets
          </button>

          <button
            onClick={() => setFilters({ custom: !filters.custom, presets: false })}
            className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
              filters.custom
                ? 'bg-indigo-500/20 text-indigo-500 border border-indigo-500/50'
                : 'bg-[#1a1a1a] text-zinc-400 border border-[#2a2a2a] hover:border-zinc-500'
            }`}
          >
            Custom
          </button>

          <select
            value={filters.language || ''}
            onChange={(e) => setFilters({ language: e.target.value || null })}
            className="px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl text-sm text-zinc-400 focus:border-indigo-500"
          >
            <option value="">All Languages</option>
            {languages.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name}
              </option>
            ))}
          </select>
        </div>

        {/* Create button */}
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium transition-colors"
        >
          <PlusIcon className="w-5 h-5" />
          Create Voice
        </button>
      </div>

      {/* Results count */}
      <div className="text-zinc-500 text-sm">
        Showing {filteredVoices.length} of {voices.length} voices
      </div>

      {/* Voice grid */}
      <VoiceGrid
        voices={filteredVoices}
        isLoading={isLoading}
        onSelect={(voice) => setSelectedVoice(voice)}
        onEdit={(voice) => {
          setSelectedVoice(voice);
          toast.success('Edit feature coming soon');
        }}
        onDelete={(voice) => {
          setSelectedVoice(voice);
          setShowDeleteConfirm(true);
        }}
        onTest={(voice) => {
          setSelectedVoice(voice);
          setShowTestModal(true);
        }}
        onToggleFavorite={(voice) => toggleFavorite(voice.id)}
        onCreateNew={() => setShowCreateModal(true)}
        showCreateCard
      />

      {/* Create Voice Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          resetCreateForm();
        }}
        title="Create New Voice"
        size="lg"
      >
        <div className="space-y-5">
          {/* Tabs */}
          <div className="flex border-b border-[#2a2a2a]">
            <button
              onClick={() => setCreateTab('upload')}
              className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                createTab === 'upload'
                  ? 'border-indigo-500 text-indigo-500'
                  : 'border-transparent text-zinc-500 hover:text-white'
              }`}
            >
              Upload Audio
            </button>
            <button
              onClick={() => setCreateTab('record')}
              className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                createTab === 'record'
                  ? 'border-indigo-500 text-indigo-500'
                  : 'border-transparent text-zinc-500 hover:text-white'
              }`}
            >
              Record Now
            </button>
          </div>

          {/* Tab content */}
          <AnimatePresence mode="wait">
            {createTab === 'upload' ? (
              <motion.div
                key="upload"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="space-y-4"
              >
                <FileUpload
                  accept={{ 'audio/*': ['.wav', '.mp3', '.flac', '.m4a'] }}
                  maxSize={60 * 1024 * 1024}
                  onFileSelect={setUploadedFile}
                  onError={(error) => toast.error(error)}
                  label="Upload Reference Audio"
                  description="WAV, MP3, FLAC, M4A (max 60 seconds)"
                />
              </motion.div>
            ) : (
              <motion.div
                key="record"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-4"
              >
                {/* Recording UI */}
                <div className="flex flex-col items-center py-8">
                  <button
                    onClick={handleToggleRecording}
                    className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
                      isRecording
                        ? 'bg-red-500 recording-pulse'
                        : 'bg-red-600 hover:bg-red-500'
                    }`}
                  >
                    {isRecording ? (
                      <div className="w-6 h-6 bg-white rounded-sm" />
                    ) : (
                      <div className="w-6 h-6 bg-white rounded-full" />
                    )}
                  </button>

                  <p className="mt-4 text-white font-medium">
                    {isRecording ? formatRecordingTime(recordingTime) : 'Click to record'}
                  </p>
                  <p className="text-zinc-500 text-sm">
                    {isRecording ? 'Recording...' : 'Max 60 seconds'}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Voice details form */}
          <div className="space-y-4 pt-4 border-t border-[#2a2a2a]">
            {/* Name */}
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Voice Name *</label>
              <input
                type="text"
                value={newVoiceName}
                onChange={(e) => setNewVoiceName(e.target.value)}
                placeholder="e.g., My Custom Voice"
                className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white placeholder-zinc-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Description</label>
              <textarea
                value={newVoiceDescription}
                onChange={(e) => setNewVoiceDescription(e.target.value)}
                placeholder="Describe this voice..."
                rows={2}
                className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white placeholder-zinc-600 resize-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Language and Color */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-zinc-400 mb-1">Language</label>
                <select
                  value={newVoiceLanguage}
                  onChange={(e) => setNewVoiceLanguage(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white focus:border-indigo-500"
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-zinc-400 mb-1">Avatar Color</label>
                <div className="flex gap-2">
                  {avatarColors.map((color) => (
                    <button
                      key={color}
                      onClick={() => setNewVoiceColor(color)}
                      className={`w-8 h-8 rounded-full transition-transform ${
                        newVoiceColor === color ? 'ring-2 ring-white scale-110' : ''
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => {
                setShowCreateModal(false);
                resetCreateForm();
              }}
              className="flex-1 py-2.5 bg-[#2a2a2a] text-white rounded-xl font-medium hover:bg-[#333] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateVoice}
              disabled={isCreating || !newVoiceName.trim() || (createTab === 'upload' && !uploadedFile)}
              className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isCreating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Voice'
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* Test Voice Modal */}
      <Modal
        isOpen={showTestModal}
        onClose={() => {
          setShowTestModal(false);
          setSelectedVoice(null);
        }}
        title={`Test Voice: ${selectedVoice?.name}`}
        size="md"
      >
        <div className="space-y-4">
          <textarea
            value={testText}
            onChange={(e) => setTestText(e.target.value)}
            placeholder="Enter test text..."
            maxLength={200}
            rows={3}
            className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white placeholder-zinc-600 resize-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
          <p className="text-right text-xs text-zinc-500">{testText.length}/200</p>

          {!isRunning && (
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-3 text-yellow-500 text-sm">
              ⚠️ Engine is offline. Please start the engine first.
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => {
                setShowTestModal(false);
                setSelectedVoice(null);
              }}
              className="flex-1 py-2.5 bg-[#2a2a2a] text-white rounded-xl font-medium hover:bg-[#333] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleTestVoice}
              disabled={isTesting || !testText.trim() || !isRunning}
              className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isTesting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Testing...
                </>
              ) : (
                'Generate Preview'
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
          setSelectedVoice(null);
        }}
        onConfirm={handleDeleteVoice}
        title="Delete Voice"
        message={`Are you sure you want to delete "${selectedVoice?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
