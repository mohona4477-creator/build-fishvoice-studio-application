import { useState } from 'react';
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';
import { useStudioStore } from '../../store/studioStore';
import { useSettingsStore } from '../../store/settingsStore';
import toast from 'react-hot-toast';

export function GenerationSettings() {
  const [isExpanded, setIsExpanded] = useState(true);
  
  const {
    speed,
    temperature,
    topP,
    repetitionPenalty,
    outputFormat,
    setSpeed,
    setTemperature,
    setTopP,
    setRepetitionPenalty,
    setOutputFormat,
  } = useStudioStore();

  const { updateSettings } = useSettingsStore();

  const handleSaveDefaults = () => {
    updateSettings({
      defaultSpeed: speed,
      defaultTemperature: temperature,
      defaultTopP: topP,
      defaultRepetitionPenalty: repetitionPenalty,
      defaultFormat: outputFormat,
    });
    toast.success('Settings saved as defaults');
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between w-full"
      >
        <h3 className="text-white font-semibold">Generation Settings</h3>
        {isExpanded ? (
          <ChevronUpIcon className="w-5 h-5 text-zinc-400" />
        ) : (
          <ChevronDownIcon className="w-5 h-5 text-zinc-400" />
        )}
      </button>

      {/* Settings panel */}
      {isExpanded && (
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 space-y-5">
          {/* Speed */}
          <div>
            <div className="flex justify-between mb-2">
              <label className="text-sm text-zinc-400">Speed</label>
              <span className="text-sm text-white font-medium">{speed.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between mt-1 text-xs text-zinc-600">
              <span>0.5x (Slow)</span>
              <span>2.0x (Fast)</span>
            </div>
          </div>

          {/* Temperature */}
          <div>
            <div className="flex justify-between mb-2">
              <label className="text-sm text-zinc-400">Temperature</label>
              <span className="text-sm text-white font-medium">{temperature.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between mt-1 text-xs text-zinc-600">
              <span>0.1 (Consistent)</span>
              <span>1.0 (Creative)</span>
            </div>
          </div>

          {/* Top-P */}
          <div>
            <div className="flex justify-between mb-2">
              <label className="text-sm text-zinc-400">Top-P</label>
              <span className="text-sm text-white font-medium">{topP.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              value={topP}
              onChange={(e) => setTopP(parseFloat(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between mt-1 text-xs text-zinc-600">
              <span>0.1 (Focused)</span>
              <span>1.0 (Diverse)</span>
            </div>
          </div>

          {/* Repetition Penalty */}
          <div>
            <div className="flex justify-between mb-2">
              <label className="text-sm text-zinc-400">Repetition Penalty</label>
              <span className="text-sm text-white font-medium">{repetitionPenalty.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min="1"
              max="2"
              step="0.1"
              value={repetitionPenalty}
              onChange={(e) => setRepetitionPenalty(parseFloat(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between mt-1 text-xs text-zinc-600">
              <span>1.0 (None)</span>
              <span>2.0 (Strong)</span>
            </div>
          </div>

          {/* Output Format */}
          <div>
            <label className="text-sm text-zinc-400 block mb-2">Output Format</label>
            <div className="flex gap-2">
              {(['wav', 'mp3', 'flac'] as const).map((format) => (
                <button
                  key={format}
                  onClick={() => setOutputFormat(format)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                    outputFormat === format
                      ? 'bg-indigo-600 text-white'
                      : 'bg-[#2a2a2a] text-zinc-400 hover:text-white'
                  }`}
                >
                  {format.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Save as defaults */}
          <button
            onClick={handleSaveDefaults}
            className="w-full py-2 text-sm text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 rounded-lg transition-colors"
          >
            Save as defaults
          </button>
        </div>
      )}
    </div>
  );
}
