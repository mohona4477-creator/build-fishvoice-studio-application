import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  SpeakerWaveIcon,
  Squares2X2Icon,
  ViewColumnsIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { TextEditor } from '../components/studio/TextEditor';
import { VoiceSelector } from '../components/studio/VoiceSelector';
import { GenerationSettings } from '../components/studio/GenerationSettings';
import { GenerationProgressBar } from '../components/studio/GenerationProgressBar';
import { AudioPreview } from '../components/studio/AudioPreview';
import { Modal } from '../components/common/Modal';
import { useStudioStore } from '../store/studioStore';
import { useEngineStore } from '../store/engineStore';
import { countWords, estimateDuration } from '../utils/audioUtils';
import toast from 'react-hot-toast';

export function Studio() {
  const navigate = useNavigate();
  const {
    text,
    selectedVoice,
    speed,
    isGenerating,
    progress,
    progressMessage,
    generatedAudio,
    segmentMode,
    setSegmentMode,
    startGeneration,
    cancelGeneration,
  } = useStudioStore();

  const { isRunning, startEngine, isLoading: engineLoading } = useEngineStore();

  const [showCreateVoice, setShowCreateVoice] = useState(false);

  const wordCount = countWords(text);
  const estimatedDuration = estimateDuration(text, speed);

  const canGenerate = text.trim().length > 0 && selectedVoice !== null && isRunning;

  const handleGenerate = async () => {
    if (!isRunning) {
      toast.error('Engine is offline. Please start the engine first.');
      return;
    }

    if (!selectedVoice) {
      toast.error('Please select a voice first.');
      return;
    }

    if (!text.trim()) {
      toast.error('Please enter some text to generate.');
      return;
    }

    // Warn for long text
    if (wordCount > 500) {
      const confirmed = window.confirm(
        `This text has ${wordCount} words and may take a while to generate. Continue?`
      );
      if (!confirmed) return;
    }

    try {
      await startGeneration();
      toast.success('Speech generated successfully!');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Generation failed');
    }
  };

  const handleStartEngine = async () => {
    toast.loading('Starting engine...', { id: 'engine-start' });
    const success = await startEngine();
    toast.dismiss('engine-start');
    if (success) {
      toast.success('Engine started!');
    } else {
      toast.error('Failed to start engine');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Left panel - Script input */}
      <div className="lg:col-span-2 space-y-6">
        {/* Text editor */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <TextEditor />
        </div>

        {/* Segment mode toggle */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-white font-semibold">Segment Mode</h3>
              <p className="text-zinc-500 text-sm">
                Split text into multiple segments for better control
              </p>
            </div>
            <button
              onClick={() => setSegmentMode(!segmentMode)}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                segmentMode ? 'bg-indigo-600' : 'bg-[#2a2a2a]'
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                  segmentMode ? 'left-7' : 'left-1'
                }`}
              />
            </button>
          </div>

          {segmentMode && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="mt-4 pt-4 border-t border-[#2a2a2a]"
            >
              <div className="flex items-center gap-2">
                <button className="flex items-center gap-2 px-3 py-1.5 text-sm bg-[#2a2a2a] hover:bg-[#333] text-white rounded-lg transition-colors">
                  <Squares2X2Icon className="w-4 h-4" />
                  Auto-split by paragraph
                </button>
                <button className="flex items-center gap-2 px-3 py-1.5 text-sm bg-[#2a2a2a] hover:bg-[#333] text-white rounded-lg transition-colors">
                  <ViewColumnsIcon className="w-4 h-4" />
                  Split by sentences
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Right panel - Voice & Settings */}
      <div className="lg:col-span-3 space-y-6">
        {/* Voice selector */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <VoiceSelector onCreateNew={() => setShowCreateVoice(true)} />
        </div>

        {/* Generation settings */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <GenerationSettings />
        </div>

        {/* Generate button */}
        <div className="space-y-4">
          {!isRunning && !isGenerating && (
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              onClick={handleStartEngine}
              disabled={engineLoading}
              className="w-full py-3 bg-yellow-600 hover:bg-yellow-500 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {engineLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Starting Engine...
                </>
              ) : (
                <>
                  <ExclamationTriangleIcon className="w-5 h-5" />
                  Engine Offline - Click to Start
                </>
              )}
            </motion.button>
          )}

          {isGenerating ? (
            <GenerationProgressBar
              progress={progress}
              message={progressMessage}
              onCancel={cancelGeneration}
            />
          ) : (
            <button
              onClick={handleGenerate}
              disabled={!canGenerate}
              className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:from-zinc-700 disabled:to-zinc-700 text-white rounded-xl font-medium transition-all flex items-center justify-center gap-2 disabled:cursor-not-allowed"
            >
              <SpeakerWaveIcon className="w-6 h-6" />
              <span className="text-lg">Generate Speech</span>
            </button>
          )}

          {/* Estimation */}
          {text.trim() && !isGenerating && (
            <div className="flex items-center justify-center gap-4 text-sm text-zinc-500">
              <span>{wordCount} words</span>
              <span>•</span>
              <span>~{Math.ceil(estimatedDuration / 60)} min estimated</span>
            </div>
          )}
        </div>

        {/* Generated audio preview */}
        {generatedAudio && <AudioPreview />}
      </div>

      {/* Create voice modal */}
      <Modal
        isOpen={showCreateVoice}
        onClose={() => setShowCreateVoice(false)}
        title="Create New Voice"
        size="lg"
      >
        <div className="space-y-4">
          <p className="text-zinc-400">
            Create a new voice by uploading a reference audio file or recording your voice.
          </p>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => {
                setShowCreateVoice(false);
                navigate('/voices?tab=upload');
              }}
              className="p-6 bg-[#111] border border-[#2a2a2a] hover:border-indigo-500 rounded-xl text-center transition-colors"
            >
              <div className="w-12 h-12 bg-indigo-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <p className="text-white font-medium">Upload Audio</p>
              <p className="text-zinc-500 text-sm mt-1">Use existing audio file</p>
            </button>

            <button
              onClick={() => {
                setShowCreateVoice(false);
                navigate('/voices?tab=record');
              }}
              className="p-6 bg-[#111] border border-[#2a2a2a] hover:border-indigo-500 rounded-xl text-center transition-colors"
            >
              <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
              </div>
              <p className="text-white font-medium">Record Voice</p>
              <p className="text-zinc-500 text-sm mt-1">Use your microphone</p>
            </button>
          </div>

          <button
            onClick={() => setShowCreateVoice(false)}
            className="w-full py-2.5 bg-[#2a2a2a] text-white rounded-xl font-medium hover:bg-[#333] transition-colors"
          >
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
}
