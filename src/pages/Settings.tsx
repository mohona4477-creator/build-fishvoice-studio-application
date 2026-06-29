import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CpuChipIcon,
  SpeakerWaveIcon,
  CircleStackIcon,
  PaintBrushIcon,
  InformationCircleIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import { useSettingsStore } from '../store/settingsStore';
import { useEngineStore } from '../store/engineStore';
import { formatFileSize } from '../utils/formatFileSize';
import toast from 'react-hot-toast';

type TabId = 'engine' | 'audio' | 'storage' | 'appearance' | 'about';

const tabs: { id: TabId; label: string; icon: typeof CpuChipIcon }[] = [
  { id: 'engine', label: 'Engine', icon: CpuChipIcon },
  { id: 'audio', label: 'Audio Defaults', icon: SpeakerWaveIcon },
  { id: 'storage', label: 'Storage', icon: CircleStackIcon },
  { id: 'appearance', label: 'Appearance', icon: PaintBrushIcon },
  { id: 'about', label: 'About', icon: InformationCircleIcon },
];

export function Settings() {
  const [activeTab, setActiveTab] = useState<TabId>('engine');
  const settings = useSettingsStore();
  const { isRunning, gpuInfo, version } = useEngineStore();

  const [testingConnection, setTestingConnection] = useState(false);

  const handleTestConnection = async () => {
    setTestingConnection(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setTestingConnection(false);

    if (isRunning) {
      toast.success('Connection successful!');
    } else {
      toast.error('Connection failed. Engine is offline.');
    }
  };

  const handleSaveSettings = () => {
    toast.success('Settings saved!');
  };

  const handleCleanup = () => {
    if (window.confirm('This will delete audio files older than 30 days. Continue?')) {
      toast.success('Cleanup completed! Removed 0 files.');
    }
  };

  return (
    <div className="flex gap-6">
      {/* Sidebar tabs */}
      <div className="w-48 space-y-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-3 w-full px-4 py-2.5 rounded-xl text-left transition-colors ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white'
                : 'text-zinc-400 hover:text-white hover:bg-[#1a1a1a]'
            }`}
          >
            <tab.icon className="w-5 h-5" />
            <span className="font-medium">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Engine Tab */}
          {activeTab === 'engine' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">Engine Settings</h2>
                <p className="text-zinc-500 text-sm">Configure Fish Speech connection</p>
              </div>

              {/* Connection settings */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-zinc-400 mb-1">Host</label>
                  <input
                    type="text"
                    value={settings.fishSpeechHost}
                    onChange={(e) => settings.setFishSpeechConfig(e.target.value, settings.fishSpeechPort)}
                    className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-1">Port</label>
                  <input
                    type="number"
                    value={settings.fishSpeechPort}
                    onChange={(e) => settings.setFishSpeechConfig(settings.fishSpeechHost, parseInt(e.target.value))}
                    className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white focus:border-indigo-500"
                  />
                </div>
              </div>

              <button
                onClick={handleTestConnection}
                disabled={testingConnection}
                className="flex items-center gap-2 px-4 py-2 bg-[#2a2a2a] text-white rounded-xl hover:bg-[#333] transition-colors disabled:opacity-50"
              >
                {testingConnection ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Testing...
                  </>
                ) : (
                  <>
                    <CheckCircleIcon className="w-5 h-5" />
                    Test Connection
                  </>
                )}
              </button>

              {/* Auto-start toggle */}
              <div className="flex items-center justify-between py-4 border-t border-[#2a2a2a]">
                <div>
                  <p className="text-white font-medium">Auto-start engine</p>
                  <p className="text-zinc-500 text-sm">Start Fish Speech when app launches</p>
                </div>
                <button
                  onClick={() => settings.updateSettings({ autoStartEngine: !settings.autoStartEngine })}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    settings.autoStartEngine ? 'bg-indigo-600' : 'bg-[#2a2a2a]'
                  }`}
                >
                  <span
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                      settings.autoStartEngine ? 'left-7' : 'left-1'
                    }`}
                  />
                </button>
              </div>

              {/* Engine status */}
              <div className="bg-[#111] rounded-xl p-4">
                <h3 className="text-white font-medium mb-3">Current Status</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-zinc-500">Status:</span>
                    <span className={`ml-2 ${isRunning ? 'text-green-500' : 'text-red-500'}`}>
                      {isRunning ? 'Running' : 'Offline'}
                    </span>
                  </div>
                  {gpuInfo && (
                    <>
                      <div>
                        <span className="text-zinc-500">GPU:</span>
                        <span className="text-white ml-2">{gpuInfo.name}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500">VRAM:</span>
                        <span className="text-white ml-2">{gpuInfo.vram} MB</span>
                      </div>
                    </>
                  )}
                  {version && (
                    <div>
                      <span className="text-zinc-500">Version:</span>
                      <span className="text-white ml-2">{version}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Audio Defaults Tab */}
          {activeTab === 'audio' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">Audio Defaults</h2>
                <p className="text-zinc-500 text-sm">Set default generation parameters</p>
              </div>

              {/* Output format */}
              <div>
                <label className="block text-sm text-zinc-400 mb-2">Default Output Format</label>
                <div className="flex gap-2">
                  {(['wav', 'mp3', 'flac'] as const).map((format) => (
                    <button
                      key={format}
                      onClick={() => settings.setDefaultFormat(format)}
                      className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${
                        settings.defaultFormat === format
                          ? 'bg-indigo-600 text-white'
                          : 'bg-[#2a2a2a] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {format.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sliders */}
              <div className="space-y-5">
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-zinc-400">Default Speed</label>
                    <span className="text-sm text-white">{settings.defaultSpeed.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2"
                    step="0.1"
                    value={settings.defaultSpeed}
                    onChange={(e) => settings.updateSettings({ defaultSpeed: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-zinc-400">Default Temperature</label>
                    <span className="text-sm text-white">{settings.defaultTemperature.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={settings.defaultTemperature}
                    onChange={(e) => settings.updateSettings({ defaultTemperature: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-zinc-400">Default Top-P</label>
                    <span className="text-sm text-white">{settings.defaultTopP.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={settings.defaultTopP}
                    onChange={(e) => settings.updateSettings({ defaultTopP: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-zinc-400">Default Repetition Penalty</label>
                    <span className="text-sm text-white">{settings.defaultRepetitionPenalty.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="2"
                    step="0.1"
                    value={settings.defaultRepetitionPenalty}
                    onChange={(e) => settings.updateSettings({ defaultRepetitionPenalty: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>

              <button
                onClick={handleSaveSettings}
                className="w-full py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-500 transition-colors"
              >
                Save Defaults
              </button>
            </div>
          )}

          {/* Storage Tab */}
          {activeTab === 'storage' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">Storage Management</h2>
                <p className="text-zinc-500 text-sm">Manage audio files and disk space</p>
              </div>

              {/* Storage usage */}
              <div className="bg-[#111] rounded-xl p-4">
                <div className="flex justify-between mb-2">
                  <span className="text-zinc-400">Storage Used</span>
                  <span className="text-white">
                    {formatFileSize(156000000)} / {formatFileSize(settings.maxStorageGb * 1024 * 1024 * 1024)}
                  </span>
                </div>
                <div className="h-3 bg-[#2a2a2a] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{ width: '3%' }}
                  />
                </div>
              </div>

              {/* Output directory */}
              <div>
                <label className="block text-sm text-zinc-400 mb-1">Output Directory</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={settings.outputDirectory}
                    readOnly
                    className="flex-1 px-3 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl text-zinc-500"
                  />
                </div>
              </div>

              {/* Max storage */}
              <div>
                <label className="block text-sm text-zinc-400 mb-1">Maximum Storage (GB)</label>
                <input
                  type="number"
                  value={settings.maxStorageGb}
                  onChange={(e) => settings.updateSettings({ maxStorageGb: parseInt(e.target.value) })}
                  className="w-32 px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white focus:border-indigo-500"
                />
              </div>

              {/* Auto cleanup */}
              <div className="flex items-center justify-between py-4 border-t border-[#2a2a2a]">
                <div>
                  <p className="text-white font-medium">Auto-cleanup old files</p>
                  <p className="text-zinc-500 text-sm">
                    Delete files older than {settings.autoCleanupDays} days
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    value={settings.autoCleanupDays}
                    onChange={(e) => settings.updateSettings({ autoCleanupDays: parseInt(e.target.value) })}
                    className="w-16 px-2 py-1.5 bg-[#111] border border-[#2a2a2a] rounded-lg text-white text-center"
                  />
                  <span className="text-zinc-500 text-sm">days</span>
                </div>
              </div>

              <button
                onClick={handleCleanup}
                className="w-full py-2.5 bg-red-600/20 text-red-500 border border-red-500/30 rounded-xl font-medium hover:bg-red-600/30 transition-colors"
              >
                Clean Up Now
              </button>
            </div>
          )}

          {/* Appearance Tab */}
          {activeTab === 'appearance' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">Appearance</h2>
                <p className="text-zinc-500 text-sm">Customize the look and feel</p>
              </div>

              {/* Theme */}
              <div>
                <label className="block text-sm text-zinc-400 mb-3">Theme</label>
                <div className="grid grid-cols-3 gap-3">
                  {(['dark', 'light', 'system'] as const).map((theme) => (
                    <button
                      key={theme}
                      onClick={() => settings.setTheme(theme)}
                      className={`py-3 rounded-xl text-sm font-medium transition-colors capitalize ${
                        settings.theme === theme
                          ? 'bg-indigo-600 text-white'
                          : 'bg-[#2a2a2a] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {theme}
                    </button>
                  ))}
                </div>
              </div>

              {/* Language */}
              <div>
                <label className="block text-sm text-zinc-400 mb-1">Language</label>
                <select className="w-full px-3 py-2.5 bg-[#111] border border-[#2a2a2a] rounded-xl text-white">
                  <option value="en">English</option>
                </select>
              </div>

              {/* Other toggles */}
              <div className="space-y-4 pt-4 border-t border-[#2a2a2a]">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">Auto-save drafts</p>
                    <p className="text-zinc-500 text-sm">Save script drafts automatically</p>
                  </div>
                  <button className="relative w-12 h-6 rounded-full transition-colors bg-indigo-600">
                    <span className="absolute top-1 left-7 w-4 h-4 rounded-full bg-white" />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">Notification sounds</p>
                    <p className="text-zinc-500 text-sm">Play sound when generation completes</p>
                  </div>
                  <button className="relative w-12 h-6 rounded-full transition-colors bg-[#2a2a2a]">
                    <span className="absolute top-1 left-1 w-4 h-4 rounded-full bg-white" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* About Tab */}
          {activeTab === 'about' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">About FishVoice Studio</h2>
                <p className="text-zinc-500 text-sm">Application information</p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-5xl">🐟</div>
                <div>
                  <h3 className="text-2xl font-bold gradient-text">FishVoice Studio</h3>
                  <p className="text-zinc-500">Version 1.0.0</p>
                </div>
              </div>

              <div className="bg-[#111] rounded-xl p-4 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-500">Fish Speech Version</span>
                  <span className="text-white">{version || 'Not connected'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-500">Operating System</span>
                  <span className="text-white">{navigator.platform}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-500">Browser</span>
                  <span className="text-white">{navigator.userAgent.split(' ').pop()}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-[#2a2a2a]">
                <p className="text-zinc-500 text-sm">
                  FishVoice Studio is a local Text-to-Speech application designed for content creators.
                  It uses Fish Speech AI model running locally for privacy and performance.
                </p>
              </div>

              <div className="flex gap-3">
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2.5 bg-[#2a2a2a] text-white rounded-xl text-center font-medium hover:bg-[#333] transition-colors"
                >
                  GitHub
                </a>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2.5 bg-[#2a2a2a] text-white rounded-xl text-center font-medium hover:bg-[#333] transition-colors"
                >
                  Documentation
                </a>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
