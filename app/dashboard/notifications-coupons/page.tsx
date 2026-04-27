'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Portal from '@/app/components/Portal';
import { useLocale } from '@/app/contexts/LocaleContext';
import { useApi } from '@/hooks/useApi';

interface Notification {
  id: string;
  title: string;
  content: string;
  targetAudience: string;
  sentDate: string;
}

interface Promotion {
  id: string;
  name: string;
  discount: string;
  targetAudience: string;
  startDate: string;
  endDate: string;
  status: 'فعال' | 'غير فعال';
}

interface ApiResponse<T> {
  key: string;
  msg: string;
  data: T;
}

interface CouponData {
  id: number;
  name: string;
  coupon_num: string;
  discount: number;
  discount_type: string;
  target_type: string;
  target_user_ids: number[];
  start_date: string;
  end_date: string;
  status: string;
}

interface CouponsResponse {
  data: CouponData[];
  pagination: {
    total_items: number;
    count_items: number;
    per_page: number;
    total_pages: number;
    current_page: number;
    next_page_url: string;
    perv_page_url: string;
  };
}

interface NotificationData {
  id: number;
  title: string;
  body: string;
  target_type: string;
  date: string;
}

interface NotificationsResponse {
  data: NotificationData[];
  pagination: {
    total_items: number;
    count_items: number;
    per_page: number;
    total_pages: number;
    current_page: number;
    next_page_url: string;
    perv_page_url: string;
  };
}


export default function NotificationsPage() {
  const router = useRouter();
  const { t } = useLocale();
  const { api } = useApi();
  const [activeTab, setActiveTab] = useState<'notifications' | 'promotions'>('promotions');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch coupons
        const couponsResponse = await api.get<ApiResponse<CouponsResponse>>('provider/coupons');
        if (couponsResponse.data && couponsResponse.data.data && Array.isArray(couponsResponse.data.data)) {
          const coupons = couponsResponse.data.data.map((coupon: CouponData) => ({
            id: coupon.id.toString(),
            name: coupon.name,
            discount: coupon.discount_type === 'ratio' ? `${coupon.discount}%` : coupon.discount.toString(),
            targetAudience: coupon.target_type === 'all_users' ? 'جميع المستخدمين' : 'مستخدمين محددين',
            startDate: coupon.start_date,
            endDate: coupon.end_date,
            status: coupon.status === 'available' ? 'فعال' : 'غير فعال' as 'فعال' | 'غير فعال',
          }));
          setPromotions(coupons);
        }

        // Fetch notifications
        const notificationsResponse = await api.get<ApiResponse<NotificationsResponse>>('provider/sent-users-notifications');
        if (notificationsResponse.data && notificationsResponse.data.data && Array.isArray(notificationsResponse.data.data)) {
          const notifs = notificationsResponse.data.data.map((notif: NotificationData) => ({
            id: notif.id.toString(),
            title: notif.title,
            content: notif.body,
            targetAudience: notif.target_type === 'all_users' ? 'جميع المستخدمين' : notif.target_type === 'customers' ? 'العملاء' : 'مقدمي الخدمة',
            sentDate: notif.date,
          }));
          setNotifications(notifs);
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Success popup
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Delete confirmation modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingPromoId, setDeletingPromoId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const openDeleteModal = (id: string) => {
    setDeletingPromoId(id);
    setShowDeleteModal(true);
  };

  const deletePromo = async () => {
    if (!deletingPromoId) return;
    setIsDeleting(true);
    try {
      await api.delete(`provider/coupons/${deletingPromoId}`);
      setPromotions(promotions.filter(p => p.id !== deletingPromoId));
      setShowDeleteModal(false);
      setSuccessMsg(t('notifCoupons.successDeletePromo'));
      setShowSuccess(true);
    } catch (error) {
      console.error('Failed to delete coupon:', error);
    } finally {
      setIsDeleting(false);
      setDeletingPromoId(null);
    }
  };

  return (
    <div className="space-y-6">

      {/* Page header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="text-right">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0C1A26]">{t('notifCoupons.title')}</h1>
          <p className="text-gray-500 mt-1 text-sm">{t('notifCoupons.subtitle')}</p>
        </div>
        <button
          onClick={activeTab === 'notifications' ? () => router.push('/dashboard/notifications-coupons/add-notification') : () => router.push('/dashboard/notifications-coupons/add-coupon')}
          className="h-[40px] w-full sm:w-[200px] text-[14px] flex items-center justify-center gap-2 px-5 py-3 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap"
        >
          <i className="ri-add-line text-base"></i>
          {activeTab === 'notifications' ? t('notifCoupons.addNotif') : t('notifCoupons.addPromo')}
        </button>
      </div>

      {/* Add button + Tabs row */}
      <div className="flex items-center justify-center gap-4 overflow-x-auto pb-1">
        <div className="flex items-center bg-[#E8EEF3] rounded-full p-1 gap-1 min-w-max">
          <button
            onClick={() => setActiveTab('promotions')}
            className={`flex items-center gap-2 px-6 sm:px-16 py-2 sm:py-2.5 rounded-full text-sm sm:text-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${activeTab === 'promotions' ? 'bg-primary text-white shadow-sm' : 'text-primary hover:bg-white/50'
              }`}
          >
            {t('notifCoupons.tabPromotions')}
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            className={`flex items-center gap-2 px-6 sm:px-16 py-2 sm:py-2.5 rounded-full text-sm sm:text-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${activeTab === 'notifications' ? 'bg-primary text-white shadow-sm' : 'text-primary hover:bg-white/50'
              }`}
          >
            {t('notifCoupons.tabNotifications')}
          </button>
        </div>
      </div>

      {/* Table card */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : activeTab === 'notifications' ? (
          notifications.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-notification-off-line text-3xl text-gray-400"></i>
              </div>
              <p className="text-gray-500">{t('notifCoupons.emptyNotif')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100" style={{ backgroundColor: '#F5F8FA' }}>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('notifCoupons.colNotifTitle')}</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('notifCoupons.colNotifContent')}</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('notifCoupons.colTarget')}</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('notifCoupons.colDate')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {notifications.map((n) => (
                    <tr key={n.id} className="hover:bg-[#F7FAFB] transition-colors">
                      <td className="px-6 py-4 text-sm font-semibold text-[#0C1A26]">{n.title}</td>
                      <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">{n.content}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{n.targetAudience}</td>
                      <td className="px-6 py-4 text-sm text-gray-500">{n.sentDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          promotions.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-price-tag-3-line text-3xl text-gray-400"></i>
              </div>
              <p className="text-gray-500">{t('notifCoupons.emptyPromo')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100" style={{ backgroundColor: '#F5F8FA' }}>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('notifCoupons.colPromoName')}</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('notifCoupons.colDiscount')}</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('notifCoupons.colTarget')}</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('notifCoupons.colDuration')}</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('notifCoupons.colStatus')}</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('notifCoupons.colAction')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {promotions.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F7FAFB] transition-colors">
                      <td className="px-6 py-4 text-sm font-semibold text-[#0C1A26]">{p.name}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{p.discount}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{p.targetAudience}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        <div>{p.startDate}</div>
                        <div className="text-xs text-gray-400">{t('notifCoupons.to')} {p.endDate}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${p.status === 'فعال'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-600'
                          }`}>
                          {p.status === 'فعال' ? t('notifCoupons.statusActive') : t('notifCoupons.statusInactive')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => router.push(`/dashboard/notifications-coupons/edit-coupon/${p.id}`)}
                            className="flex items-center border border-primary py-1.5 px-4 rounded-md gap-1 text-xs text-primary hover:text-primary/80 font-medium cursor-pointer whitespace-nowrap"
                          >
                            <i className="ri-edit-line"></i>
                            {t('notifCoupons.edit')}
                          </button>
                          <button
                            onClick={() => openDeleteModal(p.id)}
                            className="w-7 h-7 flex items-center justify-center border border-red-500 py-1.5 px-4 rounded-md text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <i className="ri-delete-bin-6-line text-base"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <Portal>
        {showDeleteModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl">
              <div className="flex flex-col items-center text-center">
                <div className='flex items-center gap-3 mb-3'>
                  <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                    <i className="ri-error-warning-line text-xl text-red-500"></i>
                  </div>
                  <h3 className="text-xl font-bold text-red-500">{t('notifCoupons.deleteTitle')}</h3>
                </div>
                <p className="font-bold mb-6">{t('notifCoupons.deleteMessage')}</p>
                <div className="flex gap-3 w-full">
                  <button
                    onClick={deletePromo}
                    disabled={isDeleting}
                    className="flex-1 py-3 px-4 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isDeleting ? (
                      <>
                        <i className="ri-loader-4-line animate-spin"></i>
                        {t('notifCoupons.deleting')}
                      </>
                    ) : (
                      t('notifCoupons.confirmDelete')
                    )}
                  </button>
                  <button
                    onClick={() => setShowDeleteModal(false)}
                    disabled={isDeleting}
                    className="py-3 px-4 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {t('notifCoupons.cancelDelete')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Portal>

      {/* Success popup */}
      <Portal>
        {showSuccess && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-sm p-8 shadow-xl text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
                <i className="ri-checkbox-circle-line text-4xl text-green-600"></i>
              </div>
              <h3 className="text-xl font-bold text-[#0C1A26] mb-2">{successMsg}</h3>
              <button
                onClick={() => setShowSuccess(false)}
                className="w-full mt-4 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/80 transition-colors cursor-pointer"
              >
                {t('notifCoupons.ok')}
              </button>
            </div>
          </div>
        )}
      </Portal>
    </div>
  );
}
