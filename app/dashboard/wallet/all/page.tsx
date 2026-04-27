'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/app/contexts/LocaleContext';
import { useApi } from '@/hooks/useApi';

interface Settlement {
  id: number;
  order_num: string;
  total_orders_amount: string;
  total_provider_amount: string;
  total_admin_commission: string;
  created_at: string;
  status: string;
}

interface Pagination {
  total_items: number;
  count_items: number;
  per_page: number;
  total_pages: number;
  current_page: number;
  next_page_url: string | null;
  perv_page_url: string | null;
}

interface AllSettlementsResponse {
  key: string;
  msg: string;
  data: {
    pagination: Pagination;
    settlements: Settlement[];
  };
}

const getStatusBadge = (status: string, t: (k: string) => string) => {
  switch (status) {
    case 'تم قبول طلبك':
      return <span className="px-3 py-1 rounded-full text-xs bg-green-100 text-green-700 whitespace-nowrap">{t('wallet.statusTransferred')}</span>;
    case 'بإنتظار الموافقة':
      return <span className="px-3 py-1 rounded-full text-xs bg-amber-100 text-amber-700 whitespace-nowrap">{t('wallet.statusUnderReview')}</span>;
    case 'طلب مرفوض':
      return <span className="px-3 py-1 rounded-full text-xs bg-red-100 text-red-600 whitespace-nowrap">{t('wallet.orderCancelled')}</span>;
    default:
      return <span className="px-3 py-1 rounded-full text-xs bg-gray-100 text-gray-600 whitespace-nowrap">{status}</span>;
  }
};

export default function AllSettlementsPage() {
  const { t } = useLocale();
  const { api } = useApi();
  const router = useRouter();

  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSettlements = async (page: number) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<AllSettlementsResponse>(`/provider/settlements/all?page=${page}`);
      if (res.key === 'success') {
        setSettlements(res.data.settlements);
        setPagination(res.data.pagination);
        setCurrentPage(res.data.pagination.current_page);
      } else {
        setError(t('wallet.loadError'));
      }
    } catch {
      setError(t('wallet.loadError'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettlements(1);
  }, []);

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        {/* <button
          onClick={() => router.back()}
          className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer"
        >
          <i className="ri-arrow-right-line text-gray-600"></i>
        </button> */}
        <h1 className="text-2xl font-bold text-[#0C1A26]">{t('wallet.settlementLog')}</h1>
      </div>

      {/* Table card */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="text-center py-16">
            <i className="ri-error-warning-line text-4xl text-red-400 mb-3 block"></i>
            <p className="text-red-500 mb-4">{error}</p>
            <button
              onClick={() => fetchSettlements(currentPage)}
              className="px-5 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary/80 transition-colors cursor-pointer"
            >
              {t('wallet.loadError')}
            </button>
          </div>
        )}

        {/* Table */}
        {!loading && !error && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-5 py-3 text-right text-sm font-medium text-gray-500">{t('wallet.colProcessNum')}</th>
                  <th className="px-5 py-3 text-right text-sm font-medium text-gray-500">{t('wallet.colRequestDate')}</th>
                  <th className="px-5 py-3 text-right text-sm font-medium text-gray-500">{t('wallet.colPrice')}</th>
                  <th className="px-5 py-3 text-right text-sm font-medium text-gray-500">{t('wallet.colStatus')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {settlements.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center text-gray-500">
                      {t('wallet.noEligibleOrders')}
                    </td>
                  </tr>
                ) : (
                  settlements.map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => router.push(`/dashboard/wallet/${s.id}`)}
                      className="hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <td className="px-5 py-3 text-sm font-medium text-primary">{s.order_num}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{s.created_at}</td>
                      <td className="px-5 py-3 text-sm font-medium text-[#0C1A26]">
                        {s.total_provider_amount} {t('wallet.currency')}
                      </td>
                      <td className="px-5 py-3">{getStatusBadge(s.status, t)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && pagination && pagination.total_pages > 1 && (
          <div className="flex items-center justify-center gap-2 px-5 py-4 border-t border-gray-100">
            <button
              onClick={() => fetchSettlements(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors cursor-pointer"
            >
              {t('notifications.previous')}
            </button>
            <span className="px-4 py-2 text-sm text-gray-600">
              {currentPage} / {pagination.total_pages}
            </span>
            <button
              onClick={() => fetchSettlements(currentPage + 1)}
              disabled={currentPage === pagination.total_pages}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors cursor-pointer"
            >
              {t('notifications.next')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
