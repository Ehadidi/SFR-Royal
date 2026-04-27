'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useApi } from '@/hooks/useApi';
import { useLocale } from '../contexts/LocaleContext';

interface OrderStatistics {
  new_orders: number;
  current_orders: number;
  finished_orders: number;
  all_products: number;
  total_revenue: string;
  total_sales: number;
}

interface OrderStatus {
  key: number | string;
  name: string;
  title: string;
  details_text: string;
}

interface LastOrder {
  id: number;
  order_num: string;
  total_price: string;
  status: string | OrderStatus;
}

interface LastNotification {
  key: string;
  name: string;
  title: string;
  details_text: string;
  body: string;
}

interface HomeData {
  order_statistics: OrderStatistics;
  last_orders: LastOrder[];
  last_notifications: LastNotification[];
}

interface HomeResponse {
  key: string;
  msg: string;
  data: HomeData;
}

const resolveStatus = (status: string | OrderStatus): string => {
  if (typeof status === 'object' && status !== null) return status.name || '';
  return String(status ?? '');
};

const getStatusInfo = (status: string | OrderStatus, t: (key: string) => string) => {
  const s = resolveStatus(status);
  const statusMap: Record<string, { label: string; color: string }> = {
    new: { label: t('dashboard.statusNew'), color: 'bg-green-100 text-green-700' },
    pending: { label: t('dashboard.statusNew'), color: 'bg-green-100 text-green-700' },
    current: { label: t('dashboard.statusCurrent'), color: 'bg-orange-100 text-orange-700' },
    processing: { label: t('dashboard.statusCurrent'), color: 'bg-orange-100 text-orange-700' },
    finished: { label: t('dashboard.statusFinished'), color: 'bg-blue-100 text-blue-700' },
    completed: { label: t('dashboard.statusFinished'), color: 'bg-blue-100 text-blue-700' },
  };
  return statusMap[s] || { label: s, color: 'bg-gray-100 text-gray-700' };
};

export default function DashboardHome() {
  const { api } = useApi();
  const { t } = useLocale();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [orderStats, setOrderStats] = useState<OrderStatistics | null>(null);
  const [lastOrders, setLastOrders] = useState<LastOrder[]>([]);
  const [lastNotifications, setLastNotifications] = useState<LastNotification[]>([]);

  useEffect(() => {
    api
      .get<HomeResponse>('/provider/home')
      .then((res) => {
        setOrderStats(res.data.order_statistics);
        setLastOrders(res.data.last_orders);
        setLastNotifications(res.data.last_notifications);
      })
      .catch(() => setError(t('dashboard.loadError')))
      .finally(() => setLoading(false));
  }, []);

  const stats = orderStats
    ? [
        {
          title: t('dashboard.totalBooks'),
          value: orderStats.all_products,
          icon: 'ri-book-2-line',
        },
        {
          title: t('dashboard.newOrders'),
          value: orderStats.new_orders,
          icon: 'ri-shopping-bag-3-line',
        },
        {
          title: t('dashboard.currentOrders'),
          value: orderStats.current_orders,
          icon: 'ri-time-line',
        },
        {
          title: t('dashboard.finishedOrders'),
          value: orderStats.finished_orders,
          icon: 'ri-checkbox-circle-line',
        },
        {
          title: t('dashboard.totalRevenue'),
          value: `${orderStats.total_revenue} ${t('dashboard.currency')}`,
          icon: 'ri-money-dollar-circle-line',
        },
      ]
    : [];

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <p className="text-red-500 text-lg">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 page-transition">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0C1A26]">{t('dashboard.welcomeTitle')}</h1>
          <p className="text-gray-600 mt-1 text-sm sm:text-base">{t('dashboard.welcomeSubtitle')}</p>
        </div>
        <Link
          href="/dashboard/books/add"
          className="h-[40px] w-full sm:w-[200px] text-[14px] flex items-center justify-center gap-2 px-5 py-3 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap"
        >
          <i className="ri-add-line text-xl"></i>
          <span className="font-medium">{t('dashboard.addNewBook')}</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6">
        {stats.map((stat, index) => (
          <div
            key={index}
            className="bg-[#F9FCFF] rounded-xl p-6 border border-[#cce6ff] hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-2">{stat.title}</p>
                <p className="text-3xl font-bold text-[#0C1A26]">{stat.value}</p>
              </div>
              <div className="w-12 h-12 rounded-lg text-white flex items-center justify-center bg-gradient-to-r from-[#09304C] to-primary">
                <i className={`${stat.icon} text-2xl`}></i>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-gray-100">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#0C1A26]">{t('dashboard.recentOrders')}</h2>
              <Link
                href="/dashboard/orders"
                className="text-sm text-primary hover:underline cursor-pointer whitespace-nowrap"
              >
                {t('dashboard.viewAll')}
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-secondary">
                  <tr>
                    <th className="px-6 py-3 text-right text-md font-semibold text-gray-600">{t('dashboard.orderNumber')}</th>
                    <th className="px-6 py-3 text-right text-md font-semibold text-gray-600">{t('dashboard.status')}</th>
                    <th className="px-6 py-3 text-right text-md font-semibold text-gray-600">{t('dashboard.price')}</th>
                    <th className="px-6 py-3 text-right text-md font-semibold text-gray-600">{t('dashboard.action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {!Array.isArray(lastOrders) || lastOrders.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-gray-500">
                        {t('dashboard.noOrders')}
                      </td>
                    </tr>
                  ) : (
                    lastOrders.map((order, idx) => {
                      const statusInfo = getStatusInfo(order.status, t);
                      return (
                        <tr key={order.id ?? idx} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm font-medium text-[#0C1A26]">{String(order.order_num ?? '')}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${statusInfo.color} whitespace-nowrap`}>
                              {statusInfo.label}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm font-semibold text-[#0C1A26]">{typeof order.total_price !== 'object' ? String(order.total_price ?? '') : ''} {t('dashboard.currency')}</td>
                          <td className="px-6 py-4">
                            <Link
                              href={`/dashboard/orders/${order.id}`}
                              className="text-primary hover:text-primary/80 text-sm font-medium cursor-pointer whitespace-nowrap"
                            >
                              {t('dashboard.viewDetails')}
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl p-3 bg-gradient-to-r from-[#09304C] to-primary">
            <h2 className="text-base font-bold text-white mb-5">{t('dashboard.adminNotifications')}</h2>
            <div className="space-y-3">
              {!Array.isArray(lastNotifications) || lastNotifications.length === 0 ? (
                <p className="text-center text-white/60 text-sm py-4">{t('dashboard.noNotifications')}</p>
              ) : (
                lastNotifications.map((notification, idx) => (
                  <div
                    key={notification.key ?? idx}
                    className="p-4 rounded-xl border border-white/10 bg-white/10 backdrop-blur-sm"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <i className="ri-information-line text-white text-sm"></i>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-white text-sm mb-1 leading-snug">
                          {String(notification.title ?? '')}
                        </h3>
                        <p className="text-xs text-white/70 leading-relaxed">{String(notification.body ?? '')}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
