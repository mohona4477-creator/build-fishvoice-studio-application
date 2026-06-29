import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  SpeakerWaveIcon,
  ClockIcon,
  MicrophoneIcon,
  CircleStackIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { StatsCard } from '../components/dashboard/StatsCard';
import { RecentGenerations } from '../components/dashboard/RecentGenerations';
import { Modal } from '../components/common/Modal';
import { useVoiceStore } from '../store/voiceStore';
import { useProjectStore } from '../store/projectStore';
import { useStudioStore } from '../store/studioStore';
import { useEngineStore } from '../store/engineStore';
import { mockDashboardStats } from '../data/mockData';
import { formatDuration } from '../utils/formatTime';
import { formatFileSize } from '../utils/formatFileSize';
import toast from 'react-hot-toast';

export function Dashboard() {
  const navigate = useNavigate();
  const { voices, fetchVoices } = useVoiceStore();
  const { generations } = useProjectStore();
  const { setText, setVoice, startGeneration, selectedVoice, isGenerating } = useStudioStore();
  const { isRunning } = useEngineStore();

  const [showQuickGenerate, setShowQuickGenerate] = useState(false);
  const [quickText, setQuickText] = useState('');

  useEffect(() => {
    fetchVoices();
  }, [fetchVoices]);

  // Calculate real stats from stores
  const totalGenerations = generations.length;
  const totalDuration = generations.reduce((acc, g) => acc + (g.durationSeconds || 0), 0);
  const totalStorage = generations.reduce((acc, g) => acc + (g.fileSizeBytes || 0), 0);

  const handleQuickGenerate = async () => {
    if (!quickText.trim()) {
      toast.error('Please enter some text');
      return;
    }

    if (!selectedVoice) {
      toast.error('Please select a voice');
      return;
    }

    if (!isRunning) {
      toast.error('Engine is offline. Please start the engine first.');
      return;
    }

    setText(quickText);
    setShowQuickGenerate(false);

    try {
      await startGeneration();
      toast.success('Audio generated successfully!');
      navigate('/studio');
    } catch (error) {
      toast.error('Generation failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Generations"
          value={totalGenerations}
          icon={<SpeakerWaveIcon className="w-6 h-6" />}
          color="indigo"
          change={{ value: 12, label: 'vs last week' }}
        />
        <StatsCard
          title="Total Audio Time"
          value={formatDuration(totalDuration)}
          icon={<ClockIcon className="w-6 h-6" />}
          color="green"
          change={{ value: 8, label: 'vs last week' }}
        />
        <StatsCard
          title="Voice Profiles"
          value={voices.length}
          icon={<MicrophoneIcon className="w-6 h-6" />}
          color="purple"
        />
        <StatsCard
          title="Storage Used"
          value={formatFileSize(totalStorage)}
          subtitle={`of ${formatFileSize(mockDashboardStats.storageMaxBytes)}`}
          icon={<CircleStackIcon className="w-6 h-6" />}
          color="yellow"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Generation activity chart */}
        <div className="lg:col-span-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <h3 className="text-white font-semibold mb-4">Generation Activity</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockDashboardStats.generationsByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                <XAxis
                  dataKey="date"
                  stroke="#71717a"
                  fontSize={12}
                  tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                />
                <YAxis stroke="#71717a" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1a1a1a',
                    border: '1px solid #2a2a2a',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: '#fff' }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#6366f1"
                  strokeWidth={2}
                  dot={{ fill: '#6366f1', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#6366f1' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top voices chart */}
        <div className="lg:col-span-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <h3 className="text-white font-semibold mb-4">Most Used Voices</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mockDashboardStats.topVoices} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                <XAxis type="number" stroke="#71717a" fontSize={12} />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#71717a"
                  fontSize={12}
                  width={60}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1a1a1a',
                    border: '1px solid #2a2a2a',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: '#fff' }}
                />
                <Bar dataKey="count" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent generations */}
      <RecentGenerations
        generations={generations.slice(0, 10)}
        onPlay={(gen) => console.log('Play', gen)}
        onDownload={(gen) => console.log('Download', gen)}
        onDelete={(gen) => console.log('Delete', gen)}
      />

      {/* Quick generate floating button */}
      <button
        onClick={() => setShowQuickGenerate(true)}
        className="fixed bottom-6 right-6 flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-full shadow-lg shadow-indigo-500/25 transition-all hover:scale-105"
      >
        <PlusIcon className="w-5 h-5" />
        <span className="font-medium">Quick Generate</span>
      </button>

      {/* Quick generate modal */}
      <Modal
        isOpen={showQuickGenerate}
        onClose={() => setShowQuickGenerate(false)}
        title="Quick Generate"
        size="lg"
      >
        <div className="space-y-4">
          {/* Text input */}
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Text</label>
            <textarea
              value={quickText}
              onChange={(e) => setQuickText(e.target.value)}
              placeholder="Enter text to generate speech..."
              className="w-full h-32 bg-[#111] border border-[#2a2a2a] rounded-xl p-3 text-white placeholder-zinc-600 resize-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Voice selector */}
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Voice</label>
            <select
              value={selectedVoice?.id || ''}
              onChange={(e) => {
                const voice = voices.find((v) => v.id === parseInt(e.target.value));
                if (voice) setVoice(voice);
              }}
              className="w-full bg-[#111] border border-[#2a2a2a] rounded-xl p-3 text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">Select a voice</option>
              {voices.map((voice) => (
                <option key={voice.id} value={voice.id}>
                  {voice.name}
                </option>
              ))}
            </select>
          </div>

          {/* Engine warning */}
          {!isRunning && (
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-3 text-yellow-500 text-sm">
              ⚠️ Engine is offline. Please start the engine first.
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setShowQuickGenerate(false)}
              className="flex-1 py-2.5 bg-[#2a2a2a] text-white rounded-xl font-medium hover:bg-[#333] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleQuickGenerate}
              disabled={!quickText.trim() || !selectedVoice || !isRunning || isGenerating}
              className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <SpeakerWaveIcon className="w-5 h-5" />
                  Generate
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
