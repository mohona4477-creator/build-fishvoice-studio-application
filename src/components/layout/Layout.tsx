import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { startEnginePolling, stopEnginePolling } from '../../store/engineStore';

// Page titles mapping
const pageTitles: Record<string, { title: string; subtitle?: string }> = {
  '/': { title: 'Dashboard', subtitle: 'Overview of your TTS activity' },
  '/studio': { title: 'Studio', subtitle: 'Create AI-powered speech' },
  '/voices': { title: 'Voices', subtitle: 'Manage your voice profiles' },
  '/projects': { title: 'Projects', subtitle: 'Organize your audio content' },
  '/history': { title: 'History', subtitle: 'Browse past generations' },
  '/settings': { title: 'Settings', subtitle: 'Configure your workspace' },
};

export function Layout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();

  // Start engine status polling
  useEffect(() => {
    startEnginePolling();
    return () => stopEnginePolling();
  }, []);

  // Get current page info
  const currentPath = location.pathname;
  const pageInfo = pageTitles[currentPath] || { title: 'FishVoice Studio' };

  // Check for project detail page
  if (currentPath.startsWith('/projects/') && currentPath !== '/projects/') {
    pageInfo.title = 'Project Details';
    pageInfo.subtitle = 'Manage project segments';
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* Main content */}
      <div
        className="transition-all duration-200"
        style={{ marginLeft: sidebarCollapsed ? 72 : 240 }}
      >
        {/* Header */}
        <Header
          title={pageInfo.title}
          subtitle={pageInfo.subtitle}
          sidebarCollapsed={sidebarCollapsed}
        />

        {/* Page content with animations */}
        <main className="p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
