'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useLocale } from '../contexts/LocaleContext';
import { useAuth } from '../contexts/AuthContext';
import { useApi } from '@/hooks/useApi';

interface TopBarProps {
  onToggleSidebar: () => void;
}

interface ProviderData {
  name: string;
  image: string;
  store_data: {
    store_image: string;
  };
}

export default function TopBar({ onToggleSidebar }: TopBarProps) {
  const { t } = useLocale();
  const { user } = useAuth();
  const { api } = useApi();
  const [providerData, setProviderData] = useState<ProviderData | null>(null);
  const [notificationCount, setNotificationCount] = useState(0);

  useEffect(() => {
    const fetchProviderData = async () => {
      try {
        const res = await api.get<{ key: string; data: ProviderData }>('/provider/settings/profile');
        if (res.key === 'success') {
          setProviderData(res.data);
        }
      } catch (error) {
        console.error('Failed to fetch provider data:', error);
      }
    };
    fetchProviderData();
  }, []);

  useEffect(() => {
    const fetchNotificationCount = async () => {
      try {
        const res = await api.get<{ key: string; data: { count: number } }>('/provider/count-notifications');
        if (res.key === 'success') {
          setNotificationCount(res.data.count);
        }
      } catch (error) {
        console.error('Failed to fetch notification count:', error);
      }
    };
    fetchNotificationCount();
  }, []);

  // Update local state when AuthContext user changes (from profile edits)
  useEffect(() => {
    if (user?.name || user?.store_image) {
      setProviderData(prev => prev ? {
        ...prev,
        name: user.name || prev.name,
        store_data: {
          ...prev.store_data,
          store_image: user.store_image || prev.store_data.store_image,
        },
      } : null);
    }
  }, [user?.name, user?.store_image]);

  return (
    <header className="bg-white border-b border-gray-100 sticky top-0 z-30 shadow-md">
      <div className="flex items-center justify-between px-6 py-3">
        <button
          onClick={onToggleSidebar}
          className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
        >
          <i className="ri-menu-line text-2xl text-gray-700"></i>
        </button>

        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/notifications"
            className="relative w-10 h-8 flex items-center justify-center rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <i className="ri-notification-3-line text-2xl text-gray-700"></i>
            {notificationCount > 0 && (
              <span className="absolute top-1 left-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                {notificationCount}
              </span>
            )}
          </Link>

          <Link
            href="/dashboard/profile"
            className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <div className="items-center gap-2 hidden sm:flex">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                {providerData?.store_data?.store_image ? (
                  <img
                    src={providerData.store_data.store_image}
                    alt={providerData.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <i className="ri-building-line text-xl text-primary"></i>
                )}
              </div>
              <p className="text-sm font-semibold text-[#0C1A26]">
                {providerData?.name || t('topbar.loading')}
              </p>
              {/* <p className="text-xs text-gray-500">{t('topbar.providerType')}</p> */}
            </div>
          </Link>
        </div>
      </div>
    </header>
  );
}
