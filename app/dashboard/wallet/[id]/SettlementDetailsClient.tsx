'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApi } from '@/hooks/useApi';
import { useLocale } from '@/app/contexts/LocaleContext';

interface SettlementOrder {
  id: number;
  order_num: string;
  user_name: string;
  product_names: string[];
  total_price: string;
  created_at: string;
  pay_type_text: string;
  status: string;
  status_text: string;
}

interface SettlementOrdersResponse {
  key: string;
  msg: string;
  data: {
    settlement_orders: SettlementOrder[];
    pagination: {
      total_items: number;
      total_pages: number;
      current_page: number;
      next_page_url: string;
      perv_page_url: string;
    };
  };
}

interface SettlementDetailsClientProps {
  settlementId: string;
}

const STATUS_CONFIG: Record<string, { bg: string; text: string; iconBg: string; icon: string }> = {
  pending:  { bg: '#FEF0E6', text: '#E07820', iconBg: '#F59F4B', icon: '/images/waiting-icon.png' },
  accepted: { bg: '#EDFAF5', text: '#15803D', iconBg: '#22C55E', icon: '/images/check-icon.png'   },
  rejected: { bg: '#FEF2F2', text: '#DC2626', iconBg: '#EF4444', icon: '/images/error-icon.png'   },
};

export default function SettlementDetailsClient({ settlementId }: SettlementDetailsClientProps) {
  const { api } = useApi();
  const { t } = useLocale();
  const router = useRouter();
  const [orders, setOrders] = useState<SettlementOrder[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get<SettlementOrdersResponse>(`/provider/settlements/orders/${settlementId}`, {
        query: { page: currentPage },
      })
      .then((res) => {
        setOrders(res.data.settlement_orders);
        setTotalPages(res.data.pagination.total_pages);
      })
      .catch(() => setError(t('wallet.detailLoadError')))
      .finally(() => setLoading(false));
  }, [settlementId, currentPage]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ri-error-warning-line text-3xl text-gray-400"></i>
          </div>
          <p className="text-gray-500 text-lg">{error}</p>
          <Link
            href="/dashboard/wallet"
            className="inline-block mt-4 text-primary hover:text-primary/80 font-medium cursor-pointer"
          >
            {t('wallet.backToWallet')}
          </Link>
        </div>
      </div>
    );
  }

  const firstOrder = orders[0];
  const statusKey = firstOrder?.status ?? 'pending';
  const statusText = firstOrder?.status_text ?? '';
  const statusCfg = STATUS_CONFIG[statusKey] ?? STATUS_CONFIG.pending;

  return (
    <div className="space-y-5">

      {/* Status banner */}
      {statusText && (
        <div
          className="rounded-xl px-5 py-3.5 flex items-center gap-3"
          style={{ backgroundColor: statusCfg.bg }}
        >
          <img src={statusCfg.icon} alt="" className="w-9 h-9 object-contain" />
          <p className="text-xl font-bold" style={{ color: statusCfg.text }}>
            {statusText}
          </p>
        </div>
      )}

      {/* Section heading */}
      <div className="text-right">
        <h2 className="text-2xl font-bold text-[#0C1A26]">{t('wallet.detailOrdersSection')}</h2>
        <p className="text-gray-500 text-sm mt-1">{t('wallet.detailOrdersSectionSubtitle')}</p>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {orders.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-shopping-bag-3-line text-3xl text-gray-400"></i>
            </div>
            <p className="text-gray-500">{t('wallet.detailNoOrders')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100" style={{ backgroundColor: '#F5F8FA' }}>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('wallet.detailColOrderNum')}</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('wallet.detailColCustomer')}</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('wallet.detailColBook')}</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('wallet.detailColPrice')}</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('wallet.detailColPayment')}</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-500">{t('wallet.detailColDate')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => router.push(`/dashboard/orders/${order.id}`)}
                    className="hover:bg-[#EEF4F9] transition-colors cursor-pointer"
                  >
                    <td className="px-6 py-4 text-sm font-semibold text-[#0C1A26]">#{order.order_num}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{order.user_name}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {order.product_names.length > 0 ? order.product_names.join('، ') : '—'}
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-[#0C1A26]">{order.total_price} {t('wallet.currency')}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{order.pay_type_text}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{order.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-1 px-6 py-4 border-t border-gray-100">
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="w-8 h-8 flex items-center justify-center rounded text-sm text-gray-400 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <i className="ri-arrow-left-double-line"></i>
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="w-8 h-8 flex items-center justify-center rounded text-sm text-gray-400 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <i className="ri-arrow-left-s-line"></i>
            </button>

            {Array.from({ length: totalPages }, (_, i) => totalPages - i).map((p) => (
              <button
                key={p}
                onClick={() => setCurrentPage(p)}
                className={`w-8 h-8 flex items-center justify-center rounded text-sm font-medium cursor-pointer transition-colors ${
                  p === currentPage
                    ? 'bg-primary text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {p}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="w-8 h-8 flex items-center justify-center rounded text-sm text-gray-400 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <i className="ri-arrow-right-s-line"></i>
            </button>
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="w-8 h-8 flex items-center justify-center rounded text-sm text-gray-400 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <i className="ri-arrow-right-double-line"></i>
            </button>
          </div>
        )}
      </div>

      {/* Back link */}
      <div>
        <Link
          href="/dashboard/wallet"
          className="inline-flex items-center gap-1.5 text-sm text-primary hover:text-primary/80 font-medium cursor-pointer"
        >
          <i className="ri-arrow-right-line"></i>
          {t('wallet.backToWallet')}
        </Link>
      </div>

    </div>
  );
}
