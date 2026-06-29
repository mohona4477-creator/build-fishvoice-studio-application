import { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  color: 'indigo' | 'green' | 'purple' | 'yellow' | 'pink';
  change?: {
    value: number;
    label: string;
  };
}

const colorClasses = {
  indigo: {
    bg: 'bg-indigo-500/10',
    icon: 'text-indigo-500',
    ring: 'ring-indigo-500/20',
  },
  green: {
    bg: 'bg-green-500/10',
    icon: 'text-green-500',
    ring: 'ring-green-500/20',
  },
  purple: {
    bg: 'bg-purple-500/10',
    icon: 'text-purple-500',
    ring: 'ring-purple-500/20',
  },
  yellow: {
    bg: 'bg-yellow-500/10',
    icon: 'text-yellow-500',
    ring: 'ring-yellow-500/20',
  },
  pink: {
    bg: 'bg-pink-500/10',
    icon: 'text-pink-500',
    ring: 'ring-pink-500/20',
  },
};

export function StatsCard({
  title,
  value,
  subtitle,
  icon,
  color,
  change,
}: StatsCardProps) {
  const colors = colorClasses[color];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5 hover:border-[#333] transition-colors"
    >
      <div className="flex items-start justify-between">
        {/* Icon */}
        <div className={`p-3 rounded-xl ${colors.bg} ring-1 ${colors.ring}`}>
          <div className={colors.icon}>{icon}</div>
        </div>

        {/* Change indicator */}
        {change && (
          <div
            className={`flex items-center gap-1 text-xs font-medium ${
              change.value >= 0 ? 'text-green-500' : 'text-red-500'
            }`}
          >
            <span>{change.value >= 0 ? '↑' : '↓'}</span>
            <span>{Math.abs(change.value)}%</span>
          </div>
        )}
      </div>

      {/* Value */}
      <div className="mt-4">
        <h3 className="text-2xl font-bold text-white">{value}</h3>
        <p className="text-zinc-500 text-sm">{title}</p>
        {subtitle && (
          <p className="text-zinc-600 text-xs mt-1">{subtitle}</p>
        )}
      </div>

      {/* Change label */}
      {change && (
        <p className="mt-2 text-xs text-zinc-600">{change.label}</p>
      )}
    </motion.div>
  );
}
