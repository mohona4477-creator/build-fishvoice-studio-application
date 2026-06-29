import { useEffect, useState } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';

interface GenerationProgressBarProps {
  progress: number;
  message: string;
  jobId?: string | null;
  onCancel?: () => void;
}

export function GenerationProgressBar({
  progress,
  message,
  onCancel,
}: GenerationProgressBarProps) {
  const [elapsedTime, setElapsedTime] = useState(0);

  // Track elapsed time
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Reset timer when generation starts
  useEffect(() => {
    if (progress === 0) {
      setElapsedTime(0);
    }
  }, [progress === 0]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get progress bar color based on progress
  const getProgressColor = () => {
    if (progress < 30) return 'from-indigo-500 to-purple-500';
    if (progress < 70) return 'from-purple-500 to-pink-500';
    return 'from-pink-500 to-green-500';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          {/* Animated spinner */}
          <div className="relative w-8 h-8">
            <svg className="animate-spin" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          </div>

          <div>
            <p className="text-white font-medium">Generating Speech</p>
            <p className="text-zinc-500 text-sm">{message}</p>
          </div>
        </div>

        {/* Cancel button */}
        {onCancel && (
          <button
            onClick={onCancel}
            className="p-2 text-zinc-400 hover:text-white hover:bg-[#2a2a2a] rounded-lg transition-colors"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Progress bar */}
      <div className="relative h-3 bg-[#2a2a2a] rounded-full overflow-hidden mb-3">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className={`absolute inset-y-0 left-0 rounded-full bg-gradient-to-r ${getProgressColor()}`}
        />
        
        {/* Animated shine effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-[shimmer_2s_infinite]" />
      </div>

      {/* Stats */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-zinc-500">
          Elapsed: <span className="text-white">{formatTime(elapsedTime)}</span>
        </span>
        <span className="text-white font-medium">{Math.round(progress)}%</span>
      </div>
    </motion.div>
  );
}
