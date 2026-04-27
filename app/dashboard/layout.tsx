'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import PageTransition from './PageTransition';
import NotificationToast, { FCMToastItem } from '@/app/components/NotificationToast';
import { useFCMForeground } from '@/hooks/useFCMForeground';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [toasts, setToasts] = useState<FCMToastItem[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio('/notification-sound.mp3');
    audio.preload = 'auto';
    audio.volume = 1;
    audioRef.current = audio;

    // Browsers block audio until a user gesture has occurred.
    // Playing + immediately pausing on the first interaction "unlocks"
    // the audio element so it can be played programmatically later.
    const unlock = () => {
      audio.play().then(() => {
        audio.pause();
        audio.currentTime = 0;
      }).catch(() => {});
      document.removeEventListener('click', unlock);
      document.removeEventListener('keydown', unlock);
      document.removeEventListener('touchstart', unlock);
    };

    document.addEventListener('click', unlock);
    document.addEventListener('keydown', unlock);
    document.addEventListener('touchstart', unlock);

    return () => {
      document.removeEventListener('click', unlock);
      document.removeEventListener('keydown', unlock);
      document.removeEventListener('touchstart', unlock);
    };
  }, []);

  const handleNotification = useCallback((item: FCMToastItem) => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
    setToasts((prev) => [...prev, item]);
  }, []);

  const handleClose = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useFCMForeground(handleNotification);
  usePageTitle();

  useEffect(() => {
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar isOpen={isSidebarOpen} />

      {/* Mobile backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <div className={`transition-all duration-300 ${isSidebarOpen ? 'md:mr-56' : 'mr-0'}`}>
        <TopBar onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} />

        <main className="p-4 sm:p-6">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>

      <NotificationToast items={toasts} onClose={handleClose} />
    </div>
  );
}
