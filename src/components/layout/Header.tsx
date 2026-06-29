import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  PlayIcon,
  StopIcon,
  Cog6ToothIcon,
  BoltIcon,
} from '@heroicons/react/24/solid';
import { useEngineStore } from '../../store/engineStore';
import toast from 'react-hot-toast';

interface HeaderProps {
  title: string;
  subtitle?: string;
  sidebarCollapsed: boolean;
}

export function Header({ title, subtitle, sidebarCollapsed }: HeaderProps) {
  const { isRunning, isLoading, gpuInfo, startEngine, stopEngine } = useEngineStore();
  const [showEngineInfo, setShowEngineInfo] = useState(false);

  const handleEngineToggle = async () => {
    if (isRunning) {
      const success = await stopEngine();
      if (success) {
        toast.success('Engine stopped');
      } else {
        toast.error('Failed to stop engine');
      }
    } else {
      toast.loading('Starting engine...', { id: 'engine-start' });
      const success = await startEngine();
      toast.dismiss('engine-start');
      if (success) {
        toast.success('Engine started successfully!');
      } else {
        toast.error('Failed to start engine');
      }
    }
  };

  return (
    <motion.header
      initial={false}
      animate={{ marginLeft: sidebarCollapsed ? 72 : 240 }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
      className="h-16 bg-[#0a0a0a] border-b border-[#2a2a2a] flex items-center justify-between px-6 sticky top-0 z-30"
    >
      {/* Title */}
      <div>
        <h1 className="text-xl font-bold text-white">{title}</h1>
        {subtitle && <p className="text-sm text-zinc-500">{subtitle}</p>}
      </div>

      {/* Engine Controls */}
      <div className="flex items-center gap-4">
        {/* Engine status badge */}
        <div
          className="relative"
          onMouseEnter={() => setShowEngineInfo(true)}
          onMouseLeave={() => setShowEngineInfo(false)}
        >
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium cursor-pointer transition-colors ${
              isRunning
                ? 'bg-green-500/10 text-green-500 hover:bg-green-500/20'
                : 'bg-red-500/10 text-red-500 hover:bg-red-500/20'
            }`}
          >
            <div className="relative">
              <div
                className={`w-2 h-2 rounded-full ${
                  isRunning ? 'bg-green-500' : 'bg-red-500'
                }`}
              />
              {isRunning && (
                <div className="absolute inset-0 w-2 h-2 rounded-full bg-green-500 animate-ping opacity-50" />
              )}
            </div>
            <span>{isRunning ? 'Engine Online' : 'Engine Offline'}</span>
          </div>

          {/* Engine info tooltip */}
          {showEngineInfo && isRunning && gpuInfo && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute right-0 top-full mt-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 w-64 shadow-xl"
            >
              <div className="flex items-center gap-2 mb-3">
                <BoltIcon className="w-4 h-4 text-yellow-500" />
                <span className="text-white font-medium">GPU Info</span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-500">GPU</span>
                  <span className="text-white">{gpuInfo.name}</span>
                </div>
                {gpuInfo.vram && (
                  <div className="flex justify-between">
                    <span className="text-zinc-500">VRAM</span>
                    <span className="text-white">{gpuInfo.vram} MB</span>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>

        {/* Engine toggle button */}
        <button
          onClick={handleEngineToggle}
          disabled={isLoading}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all ${
            isRunning
              ? 'bg-red-600 hover:bg-red-500 text-white'
              : 'bg-green-600 hover:bg-green-500 text-white'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>{isRunning ? 'Stopping...' : 'Starting...'}</span>
            </>
          ) : isRunning ? (
            <>
              <StopIcon className="w-4 h-4" />
              <span>Stop Engine</span>
            </>
          ) : (
            <>
              <PlayIcon className="w-4 h-4" />
              <span>Start Engine</span>
            </>
          )}
        </button>

        {/* Settings button */}
        <button
          onClick={() => window.location.href = '/settings'}
          className="p-2 text-zinc-400 hover:text-white hover:bg-[#1a1a1a] rounded-xl transition-colors"
        >
          <Cog6ToothIcon className="w-5 h-5" />
        </button>
      </div>
    </motion.header>
  );
}
