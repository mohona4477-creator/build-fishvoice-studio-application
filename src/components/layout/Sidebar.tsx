import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  HomeIcon,
  MicrophoneIcon,
  FolderIcon,
  ClockIcon,
  Cog6ToothIcon,
  SpeakerWaveIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import { useEngineStore } from '../../store/engineStore';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const navItems = [
  { path: '/', icon: HomeIcon, label: 'Dashboard' },
  { path: '/studio', icon: SpeakerWaveIcon, label: 'Studio' },
  { path: '/voices', icon: MicrophoneIcon, label: 'Voices' },
  { path: '/projects', icon: FolderIcon, label: 'Projects' },
  { path: '/history', icon: ClockIcon, label: 'History' },
  { path: '/settings', icon: Cog6ToothIcon, label: 'Settings' },
];

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { isRunning } = useEngineStore();

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 240 }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
      className="fixed left-0 top-0 bottom-0 bg-[#111111] border-r border-[#2a2a2a] flex flex-col z-40"
    >
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[#2a2a2a]">
        <div className="flex items-center gap-2 overflow-hidden">
          <span className="text-2xl">🐟</span>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="font-bold text-lg gradient-text whitespace-nowrap"
            >
              FishVoice
            </motion.span>
          )}
        </div>
        <button
          onClick={onToggle}
          className="p-1.5 text-zinc-500 hover:text-white hover:bg-[#2a2a2a] rounded-lg transition-colors"
        >
          {collapsed ? (
            <ChevronRightIcon className="w-4 h-4" />
          ) : (
            <ChevronLeftIcon className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 overflow-y-auto">
        <ul className="space-y-1 px-3">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'text-zinc-400 hover:text-white hover:bg-[#1a1a1a]'
                  }`
                }
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    className="font-medium whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Engine Status */}
      <div className="p-4 border-t border-[#2a2a2a]">
        <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
          <div className="relative">
            <div
              className={`w-3 h-3 rounded-full ${
                isRunning ? 'bg-green-500' : 'bg-red-500'
              }`}
            />
            {isRunning && (
              <div className="absolute inset-0 w-3 h-3 rounded-full bg-green-500 animate-ping opacity-50" />
            )}
          </div>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <p className="text-xs text-zinc-400">Engine Status</p>
              <p className={`text-sm font-medium ${isRunning ? 'text-green-500' : 'text-red-500'}`}>
                {isRunning ? 'Running' : 'Offline'}
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </motion.aside>
  );
}
