'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import { useLocale } from '../contexts/LocaleContext';
import { useAuth } from '../contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import Portal from '../components/Portal';

interface SidebarProps {
  isOpen: boolean;
}

export default function Sidebar({ isOpen }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLocale();
  const { logout } = useAuth();
  const { api } = useApi();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const menuItems = [
    {
      name: t('sidebar.home'),
      href: '/dashboard',
      icon: 'ri-home-5-line',
      exact: true,
    },
    {
      name: t('sidebar.bookManagement'),
      href: '/dashboard/books',
      icon: 'ri-book-2-line',
    },
    {
      name: t('sidebar.orders'),
      href: '/dashboard/orders',
      icon: 'ri-shopping-bag-3-line'
    },
    {
      name: t('sidebar.wallet'),
      href: '/dashboard/wallet',
      icon: 'ri-wallet-3-line'
    },
    {
      name: t('sidebar.reviews'),
      href: '/dashboard/reviews',
      icon: 'ri-star-line'
    },
    {
      name: t('sidebar.notifications'),
      href: '/dashboard/notifications-coupons',
      icon: 'ri-price-tag-3-line'
    },
    {
      name: t('sidebar.support'),
      href: '/dashboard/support',
      icon: 'ri-customer-service-2-line'
    },
    {
      name: t('sidebar.logout'),
      href: '/provider-auth',
      icon: 'ri-logout-box-r-line'
    }
  ];

  return (
    <aside
      className={`fixed top-0 right-0 h-full bg-[#fff] transition-all duration-300 z-40 ${isOpen ? 'w-56' : 'w-0'
        } overflow-hidden`}
    >
      <div className="flex flex-col h-full">
        <div className="py-3 px-6 border-b border-white/10">
          <Link href="/dashboard">
            <Image
              src="/images/logo.png"
              alt="سِفر"
              width={120}
              height={40}
              className="h-16 w-auto"
            />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto py-6">
          <ul className="space-y-1 px-3">
            {menuItems.map((item) => {
              const isActive = item.exact ? pathname === item.href : pathname === item.href || pathname?.startsWith(item.href + '/');
              const isLogout = item.icon === 'ri-logout-box-r-line';

              return (
                <li key={item.name}>
                  {isLogout ? (
                    <button
                      onClick={() => setShowLogoutModal(true)}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all cursor-pointer whitespace-nowrap text-red-600 hover:bg-red-50"
                    >
                      <div className="w-5 h-5 flex items-center justify-center">
                        <i className={`${item.icon} text-xl`}></i>
                      </div>
                      <span className="font-medium">{item.name}</span>
                    </button>
                  ) : (
                    <Link
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all cursor-pointer whitespace-nowrap ${isActive
                        ? 'bg-primary text-white'
                        : 'text-[#374151] hover:bg-white/10 hover:text-[#243146]'
                        }`}
                    >
                      <div className="w-5 h-5 flex items-center justify-center">
                        <i className={`${item.icon} text-xl`}></i>
                      </div>
                      <span className="font-medium">{item.name}</span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Logout Confirmation Modal */}
      <Portal>
        {showLogoutModal && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
              <div className="text-center mb-6">
                <div className='flex justify-center items-center gap-3 mb-2'>
                  <i className="ri-logout-box-r-line text-3xl text-red-500"></i>
                  <h3 className="text-xl font-bold text-red-500">{t('topbar.logoutTitle')}</h3>
                </div>
                <p className="font-bold text-md">{t('topbar.logoutConfirmation')}</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={async () => {
                    setIsLoggingOut(true);
                    try {
                      const result = await api.delete<{ key: string; msg?: string }>('/provider/sign-out');
                      if (result.key === 'success') {
                        await logout();
                        router.push('/auth');
                      }
                    } catch (error) {
                      console.error('Logout failed:', error);
                      await logout();
                      router.push('/auth');
                    } finally {
                      setIsLoggingOut(false);
                      setShowLogoutModal(false);
                    }
                  }}
                  disabled={isLoggingOut}
                  className="flex-1 py-3 bg-red-500 text-white rounded-md font-semibold hover:bg-red-600 transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {isLoggingOut && <i className="ri-loader-4-line animate-spin"></i>}
                  {t('topbar.logoutConfirm')}
                </button>
                <button
                  onClick={() => setShowLogoutModal(false)}
                  disabled={isLoggingOut}
                  className="w-28 py-3 bg-[#D5E6F4] rounded-md font-semibold hover:bg-gray-200 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {t('topbar.cancel')}
                </button>
              </div>
            </div>
          </div>
        )}
      </Portal>
    </aside>
  );
}
