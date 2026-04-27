'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApi } from '@/hooks/useApi';
import { useLocale } from '@/app/contexts/LocaleContext';

type OrderTab = 'new' | 'inProgress' | 'completed' | 'cancelled';

interface Order {
  id: number;
  order_num: string;
  user_name: string;
  product_names: string[];
  total_price: string;
  created_at: string;
  address_name: string;
  pay_type_text: string;
  pay_type: string;
  status: string;
  status_text: string;
  currency: string;
}

interface OrdersResponse {
  key: string;
  msg: string;
  data: {
    orders: Order[];
    pagination: {
      total_items: number;
      total_pages: number;
      current_page: number;
      next_page_url: string | null;
      perv_page_url: string | null;
    };
  };
}

const TAB_ENDPOINTS: Record<OrderTab, string> = {
  new: '/provider/orders/new',
  inProgress: '/provider/orders/current',
  completed: '/provider/orders/finished',
  cancelled: '/provider/orders/canceled',
};


export default function OrdersPage() {
  const { api } = useApi();
  const router = useRouter();
  const { t } = useLocale();
  const [activeTab, setActiveTab] = useState<OrderTab>('new');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get<OrdersResponse>(TAB_ENDPOINTS[activeTab])
      .then((res) => setOrders(res.data.orders))
      .catch(() => setError(t('orders.loadError')))
      .finally(() => setLoading(false));
  }, [activeTab]);

  const TAB_EMPTY: Record<OrderTab, string> = {
    new: t('orders.emptyNew'),
    inProgress: t('orders.emptyInProgress'),
    completed: t('orders.emptyCompleted'),
    cancelled: t('orders.emptyCancelled'),
  };

  const tabs: { id: OrderTab; label: string }[] = [
    { id: 'new', label: t('orders.tabNew') },
    { id: 'inProgress', label: t('orders.tabInProgress') },
    { id: 'completed', label: t('orders.tabCompleted') },
    { id: 'cancelled', label: t('orders.tabCancelled') },
  ];

  return (
    <div className="space-y-6">
      <div className="text-right">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0C1A26]">{t('orders.title')}</h1>
        <p className="text-gray-600 mt-1 text-sm sm:text-base">{t('orders.subtitle')}</p>
      </div>

      {/* Tabs */}
      <div className="flex justify-center overflow-x-auto pb-1">
        <div className="inline-flex items-center bg-[#E8EEF3] rounded-full p-1 gap-1 min-w-max">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 sm:px-6 py-2 sm:py-2.5 rounded-full text-sm sm:text-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${activeTab === tab.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-primary hover:bg-white/50'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table card */}
      <div className="bg-white rounded-md border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : error ? (
          <div className="text-center py-16">
            <p className="text-red-500">{error}</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-shopping-bag-3-line text-3xl text-gray-400"></i>
            </div>
            <p className="text-gray-500 text-lg">{TAB_EMPTY[activeTab]}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-secondary">
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('orders.colOrderNum')}</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('orders.colCustomer')}</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('orders.colBook')}</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('orders.colPrice')}</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('orders.colPayment')}</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('orders.colDate')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-[#EEF4F9] transition-colors cursor-pointer"
                    onClick={() => router.push(`/dashboard/orders/${order.id}`)}
                  >
                    <td className="px-6 py-4 text-sm font-semibold text-[#0C1A26]">{order.order_num}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{order.user_name}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{order.product_names.join('، ')}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-[#0C1A26]">{order.total_price} {order.currency}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{order.pay_type_text}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{order.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
