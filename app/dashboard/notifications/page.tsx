'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/app/contexts/LocaleContext';
import { useApi } from '@/hooks/useApi';
import Portal from '@/app/components/Portal';

interface Notification {
  id: string;
  type: string;
  target_type: string | null;
  title: string;
  body: string;
  data: {
    order_id?: string;
    order_num?: string;
    type?: string;
    order_type?: string;
    user_name?: string;
    guard?: string | null;
  };
  created_at: string;
}

interface NotificationsResponse {
  key: string;
  msg: string;
  data: {
    pagination: {
      total_items: number;
      count_items: number;
      per_page: number;
      total_pages: number;
      current_page: number;
      next_page_url: string;
      perv_page_url: string;
    };
    data: Notification[];
  };
}

export default function NotificationsPage() {
  const { t } = useLocale();
  const { api } = useApi();
  const router = useRouter();
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);

  const fetchNotifications = async (page: number = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<NotificationsResponse>(`/provider/notifications?paginate=20&page=${page}`);
      if (res.key === 'success') {
        setNotifications(res.data.data);
        setTotalPages(res.data.pagination.total_pages);
        setCurrentPage(res.data.pagination.current_page);
      } else {
        setError(t('notifications.error'));
      }
    } catch {
      setError(t('notifications.error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications(1);
  }, []);

  const handleDeleteNotification = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await api.delete<{ key: string; msg: string }>(`/provider/delete-notification/${id}`);
      if (res.key === 'success') {
        setNotifications(prev => prev.filter(n => n.id !== id));
      }
    } catch {
      console.error('Failed to delete notification');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteAll = async () => {
    setDeletingAll(true);
    try {
      const res = await api.delete<{ key: string; msg: string }>('/provider/delete-notifications');
      if (res.key === 'success') {
        setNotifications([]);
        setShowDeleteAllModal(false);
      }
    } catch {
      console.error('Failed to delete all notifications');
    } finally {
      setDeletingAll(false);
    }
  };
  
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'new_order':
        return 'ri-shopping-bag-3-line';
      case 'settlement':
        return 'ri-wallet-3-line';
      case 'message':
        return 'ri-message-2-line';
      default:
        return 'ri-notification-3-line';
    }
  };

  return (
    <div className="">
      {/* Header */}
      <div className="">
        <h1 className="text-2xl font-bold text-[#0C1A26] mb-2">{t('notifications.title')}</h1>
        <p className="text-gray-500">{t('notifications.subtitle')}</p>
      </div>

      {/* Delete All Button */}
      {notifications.length > 0 && (
        <div className="mb-4 flex justify-end">
          <button
            onClick={() => setShowDeleteAllModal(true)}
            className="px-4 py-2 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
          >
            {t('notifications.deleteAll')}
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-16">
          <i className="ri-loader-4-line animate-spin text-4xl text-primary"></i>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="text-center py-16">
          <i className="ri-error-warning-line text-4xl text-red-500 mb-4"></i>
          <p className="text-red-500">{error}</p>
          <button
            onClick={() => fetchNotifications(currentPage)}
            className="mt-4 px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors cursor-pointer"
          >
            {t('notifications.retry')}
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && notifications.length === 0 && (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ri-notification-off-line text-4xl text-gray-400"></i>
          </div>
          <p className="text-gray-500 text-lg">{t('notifications.empty')}</p>
        </div>
      )}

      {/* Notifications List */}
      {!loading && !error && notifications.length > 0 && (
        <div className="space-y-4">
          {notifications.map((notification) => {
            const orderId = notification.data?.order_id;
            const isClickable = !!orderId;
            return (
              <div
                key={notification.id}
                onClick={() => isClickable && router.push(`/dashboard/orders/${orderId}`)}
                className={`bg-white rounded-xl border border-gray-100 p-5 hover:shadow-md transition-shadow ${isClickable ? 'cursor-pointer hover:border-primary/30' : ''}`}
              >
                <div className="flex items-start gap-4">
                  {/* Icon */}
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <i className={`${getNotificationIcon(notification.type)} text-2xl text-primary`}></i>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold text-[#0C1A26] mb-1">
                      {notification.title}
                    </h3>
                    <p className="text-sm text-gray-600 mb-2">
                      {notification.body}
                    </p>
                    <p className="text-xs text-gray-400">{notification.created_at}</p>
                  </div>

                  {/* Delete Button */}
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteNotification(notification.id); }}
                    disabled={deletingId === notification.id}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-red-500 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-50 flex-shrink-0"
                  >
                    {deletingId === notification.id ? (
                      <i className="ri-loader-4-line animate-spin"></i>
                    ) : (
                      <i className="ri-delete-bin-line text-xl"></i>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && !error && totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <button
            onClick={() => fetchNotifications(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-4 py-2 rounded-lg border border-gray-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors cursor-pointer"
          >
            {t('notifications.previous')}
          </button>
          
          <span className="px-4 py-2 text-sm text-gray-600">
            {currentPage} / {totalPages}
          </span>
          
          <button
            onClick={() => fetchNotifications(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="px-4 py-2 rounded-lg border border-gray-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors cursor-pointer"
          >
            {t('notifications.next')}
          </button>
        </div>
      )}

      {/* Delete All Modal */}
      {showDeleteAllModal && (
        <Portal>
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl p-6 max-w-md w-full">
              <div className="text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="ri-delete-bin-line text-3xl text-red-500"></i>
                </div>
                <h3 className="text-xl font-bold text-[#0C1A26] mb-2">
                  {t('notifications.deleteAllConfirmTitle')}
                </h3>
                <p className="text-gray-500 mb-6">
                  {t('notifications.deleteAllConfirm')}
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowDeleteAllModal(false)}
                    className="flex-1 px-4 py-3 border border-gray-200 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    {t('notifications.cancel')}
                  </button>
                  <button
                    onClick={handleDeleteAll}
                    disabled={deletingAll}
                    className="flex-1 px-4 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {deletingAll ? (
                      <i className="ri-loader-4-line animate-spin"></i>
                    ) : (
                      t('notifications.deleteAll')
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
}
