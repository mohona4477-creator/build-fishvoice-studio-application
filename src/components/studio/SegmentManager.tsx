import { useState } from 'react';
import { Reorder } from 'framer-motion';
import {
  TrashIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  Bars3Icon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import { useStudioStore } from '../../store/studioStore';
import { useVoiceStore } from '../../store/voiceStore';
import { Segment } from '../../types';

export function SegmentManager() {
  const {
    segments,
    addSegment,
    updateSegment,
    removeSegment,
    reorderSegments,
    selectedVoice,
  } = useStudioStore();
  
  const { voices } = useVoiceStore();
  
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleReorder = (_newOrder: Segment[]) => {
    // Reorder is handled by drag and drop
    // The actual reordering would be implemented with proper indices
  };

  if (segments.length === 0) {
    return (
      <div className="text-center py-8 text-zinc-500">
        <p className="mb-4">No segments yet. Add text and split it into segments.</p>
        <button
          onClick={() => addSegment()}
          className="flex items-center gap-2 mx-auto px-4 py-2 bg-[#2a2a2a] text-white rounded-lg hover:bg-[#333] transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          Add Segment
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Reorder.Group values={segments} onReorder={handleReorder} className="space-y-2">
        {segments.map((segment, index) => (
          <Reorder.Item
            key={segment.id}
            value={segment}
            className="bg-[#111] border border-[#2a2a2a] rounded-xl p-3"
          >
            <div className="flex items-start gap-3">
              {/* Drag handle */}
              <div className="cursor-grab active:cursor-grabbing p-1 text-zinc-500 hover:text-white">
                <Bars3Icon className="w-4 h-4" />
              </div>

              {/* Segment number */}
              <div className="w-6 h-6 bg-indigo-500/20 rounded flex items-center justify-center text-indigo-400 text-xs font-medium flex-shrink-0">
                {index + 1}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                {editingId === segment.id ? (
                  <textarea
                    value={segment.text}
                    onChange={(e) => updateSegment(segment.id, { text: e.target.value })}
                    onBlur={() => setEditingId(null)}
                    autoFocus
                    className="w-full bg-transparent border border-indigo-500 rounded-lg p-2 text-white text-sm resize-none focus:outline-none"
                    rows={3}
                  />
                ) : (
                  <p
                    onClick={() => setEditingId(segment.id)}
                    className="text-white text-sm cursor-text line-clamp-2 hover:line-clamp-none"
                  >
                    {segment.text || 'Click to add text...'}
                  </p>
                )}

                {/* Voice selector */}
                <div className="flex items-center gap-2 mt-2">
                  <select
                    value={segment.voiceId || selectedVoice?.id || ''}
                    onChange={(e) => {
                      const voice = voices.find((v) => v.id === parseInt(e.target.value));
                      updateSegment(segment.id, { voiceId: parseInt(e.target.value), voice });
                    }}
                    className="text-xs bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-2 py-1 text-zinc-400 focus:border-indigo-500"
                  >
                    <option value="">Select voice</option>
                    {voices.map((voice) => (
                      <option key={voice.id} value={voice.id}>
                        {voice.name}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1 text-xs text-zinc-500">
                    <span>Pause:</span>
                    <input
                      type="number"
                      value={segment.pauseAfter}
                      onChange={(e) => updateSegment(segment.id, { pauseAfter: parseInt(e.target.value) || 0 })}
                      className="w-16 bg-[#1a1a1a] border border-[#2a2a2a] rounded px-2 py-0.5 text-white"
                      min={0}
                      max={5000}
                      step={100}
                    />
                    <span>ms</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    if (index > 0) {
                      reorderSegments(index, index - 1);
                    }
                  }}
                  disabled={index === 0}
                  className="p-1 text-zinc-500 hover:text-white disabled:opacity-30"
                >
                  <ChevronUpIcon className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    if (index < segments.length - 1) {
                      reorderSegments(index, index + 1);
                    }
                  }}
                  disabled={index === segments.length - 1}
                  className="p-1 text-zinc-500 hover:text-white disabled:opacity-30"
                >
                  <ChevronDownIcon className="w-4 h-4" />
                </button>
                <button
                  onClick={() => removeSegment(segment.id)}
                  className="p-1 text-zinc-500 hover:text-red-500"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </Reorder.Item>
        ))}
      </Reorder.Group>

      {/* Add segment button */}
      <button
        onClick={() => addSegment()}
        className="w-full py-2 border-2 border-dashed border-[#2a2a2a] hover:border-indigo-500 rounded-xl text-zinc-500 hover:text-white transition-colors flex items-center justify-center gap-2"
      >
        <PlusIcon className="w-4 h-4" />
        Add Segment
      </button>
    </div>
  );
}
