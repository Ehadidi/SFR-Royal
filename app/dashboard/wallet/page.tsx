'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Portal from '@/app/components/Portal';
import ErrorToast from '@/app/components/ErrorToast';
import { useLocale } from '@/app/contexts/LocaleContext';
import { useApi } from '@/hooks/useApi';

interface WalletStatsData {
  total_sales: string;
  commission_ratio: number;
  net_profits: string;
  msg: string;
  send_request_button: boolean;
}

interface Settlement {
  id: number;
  order_num: string;
  total_orders_amount: string;
  total_provider_amount: string;
  total_admin_commission: string;
  created_at: string;
  status: string;
}

interface SettlementsData {
  settlements: Settlement[];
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

interface EligibleOrder {
  id: number;
  order_num: string;
  created_at: string;
  total_amount: string;
  status: string;
}

interface EligibleOrdersData {
  orders: EligibleOrder[];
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

export default function WalletPage() {
  const { api } = useApi();
  const { t } = useLocale();
  const router = useRouter();
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [requestLoading, setRequestLoading] = useState(false);
  const [errorToast, setErrorToast] = useState('');
  const [activeTab, setActiveTab] = useState<'due' | 'new' | 'ended'>('due');
  const [walletStatsData, setWalletStatsData] = useState<WalletStatsData | null>(null);
  const [pendingSettlements, setPendingSettlements] = useState<Settlement[]>([]);
  const [finishedSettlements, setFinishedSettlements] = useState<Settlement[]>([]);
  const [eligibleOrders, setEligibleOrders] = useState<EligibleOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [indexDetailsRes, pendingRes, finishedRes, eligibleRes] = await Promise.all([
          api.get<{ key: string; msg: string; data: WalletStatsData }>('/provider/settlements/index-details'),
          api.get<{ key: string; msg: string; data: SettlementsData }>('/provider/settlements/pending'),
          api.get<{ key: string; msg: string; data: SettlementsData }>('/provider/settlements/finished'),
          api.get<{ key: string; msg: string; data: EligibleOrdersData }>('/provider/settlements/eligible-orders'),
        ]);
        setWalletStatsData(indexDetailsRes.data);
        setPendingSettlements(pendingRes.data.settlements);
        setFinishedSettlements(finishedRes.data.settlements);
        setEligibleOrders(eligibleRes.data.orders);
      } catch {
        setError(t('wallet.loadError'));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const walletStats = walletStatsData ? [
    {
      titleKey: 'totalSales',
      value: walletStatsData.total_sales,
      currency: 'ر.س',
      image: '/images/dollar-icon.png',
    },
    {
      titleKey: 'commissionRate',
      value: walletStatsData.commission_ratio.toString(),
      currency: '%/',
      image: '/images/persintag-icon.png',
    },
    {
      titleKey: 'netProfit',
      value: walletStatsData.net_profits,
      currency: 'ر.س',
      image: '/images/wallet-icon.png',
    },
  ] : [];

  const mapStatus = (status: string) => {
    switch (status) {
      case 'بإنتظار الموافقة': return 'waiting';
      case 'تم قبول طلبك': return 'accepted';
      case 'طلب مرفوض': return 'cancelled';
      default: return 'waiting';
    }
  };

  const newOrders = pendingSettlements.map((settlement) => ({
    settlementId: settlement.id,
    id: settlement.order_num,
    amount: settlement.total_provider_amount,
    status: mapStatus(settlement.status),
  }));

  const endedOrders = finishedSettlements.map((settlement) => ({
    settlementId: settlement.id,
    id: settlement.order_num,
    amount: settlement.total_provider_amount,
    status: mapStatus(settlement.status),
  }));

  const getOrderStatusBadge = (status: string) => {
    switch (status) {
      case 'waiting':
        return <span className="px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-600 whitespace-nowrap">{t('wallet.orderWaiting')}</span>;
      case 'accepted':
        return <span className="px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-600 whitespace-nowrap">{t('wallet.orderAccepted')}</span>;
      case 'cancelled':
        return <span className="px-2 py-0.5 rounded-full text-xs bg-red-100 text-red-600 whitespace-nowrap">{t('wallet.orderCancelled')}</span>;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <span className="px-3 py-1 rounded-full text-xs bg-green-100 text-green-700 whitespace-nowrap">{t('wallet.statusTransferred')}</span>;
      case 'pending':
        return <span className="px-3 py-1 rounded-full text-xs bg-amber-100 text-amber-700 whitespace-nowrap">{t('wallet.statusUnderReview')}</span>;
      case 'done':
        return <span className="px-3 py-1 rounded-full text-xs bg-red-100 text-red-600 whitespace-nowrap">{t('wallet.statusDone')}</span>;
      default:
        return null;
    }
  };

  const handleSendRequest = async () => {
    setRequestLoading(true);
    try {
      const res = await api.post<{ key: string; msg: string }>('/provider/settlements/send-request');
      if (res.key === 'success') {
        setShowSuccessPopup(true);
      } else {
        setErrorToast(res.msg || t('wallet.requestFailed'));
      }
    } catch {
      setErrorToast(t('wallet.requestFailed'));
    } finally {
      setRequestLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-16">
        <p className="text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <div>
      {/* Settlement request banner */}
      <div className="rounded-md p-5 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-primary">
        <div className="flex items-center gap-4 flex-1">
          <div className="w-12 h-12 flex-shrink-0 flex items-center justify-center rounded-full bg-white/20">
            <img src="/images/sattelment-icon.png" alt="settelment" />
          </div>
          <div className="text-right">
            <h3 className="text-white font-bold text-xl sm:text-2xl mb-0.5">{t('wallet.settlementTitle')}</h3>
            <p className="text-blue-200 text-sm">{t('wallet.settlementSubtitle')}</p>
          </div>
        </div>
        <button
          onClick={handleSendRequest}
          disabled={requestLoading}
          className="px-6 py-2 w-full sm:w-64 bg-white rounded-full text-md font-bold text-primary hover:bg-gray-100 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {requestLoading && <i className="ri-loader-4-line animate-spin"></i>}
          {t('wallet.settlementBtn')}
        </button>
      </div>

      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold mb-2 text-[#0C1A26]">{t('wallet.title')}</h1>
        <p className="text-gray-500 text-sm">{t('wallet.subtitle')}</p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {walletStats.map((stat, index) => (
          <div key={index} className="bg-white rounded-xl px-5 py-10 border border-secondary flex items-center justify-between gap-4">
            <div>
              <p className="text-gray-500 text-sm mb-1">{t(`wallet.${stat.titleKey}`)}</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-[#0C1A26]">{stat.value}</span>
                <span className="text-sm text-gray-400">{stat.currency}</span>
              </div>
            </div>
            <img src={stat.image} alt={t(`wallet.${stat.titleKey}`)} className="w-14 object-contain" />
          </div>
        ))}
      </div>

      {/* Info box */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl px-5 py-4 mb-6">
        <div className="flex items-center gap-2 mb-1">
          <i className="ri-information-line text-primary"></i>
          <h3 className="font-semibold text-[#1E3A8A] text-sm">{t('wallet.infoTitle')}</h3>
        </div>
        <p className="text-[#1E40AF] text-sm text-right leading-relaxed">
          {t('wallet.infoContent')}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex justify-center gap-2 bg-gray-100 rounded-full p-1.5 mb-6 w-fit mx-auto overflow-x-auto">
        {(['due', 'new', 'ended'] as const).map((key) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`px-5 sm:px-8 py-2 rounded-full text-sm sm:text-lg font-medium transition-colors cursor-pointer whitespace-nowrap ${activeTab === key
              ? 'bg-primary text-white shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            {t(`wallet.tab${key.charAt(0).toUpperCase() + key.slice(1)}`)}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'due' && (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="text-xl font-bold text-[#0C1A26]">{t('wallet.settlementLog')}</h2>
            <Link href="/dashboard/wallet/all" className="text-sm text-primary cursor-pointer hover:underline">{t('wallet.viewAll')}</Link>
          </div>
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
                {eligibleOrders.length > 0 ? (
                  eligibleOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3 text-sm font-medium text-primary">{order.order_num}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{order.created_at}</td>
                      <td className="px-5 py-3 text-sm font-medium text-[#0C1A26]">{order.total_amount} {t('wallet.currency')}</td>
                      <td className="px-5 py-3">{getStatusBadge(order.status)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-gray-500">
                      {t('wallet.noEligibleOrders')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(activeTab === 'new' || activeTab === 'ended') && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {(activeTab === 'new' ? newOrders : endedOrders).map((order, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-xs text-gray-400 mb-1">{t('wallet.orderStatusLabel')}</p>
                  {getOrderStatusBadge(order.status)}
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400 mb-1">{t('wallet.orderNumLabel')}</p>
                  <p className="text-sm font-semibold text-primary">{order.id}</p>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <button
                  onClick={() => router.push(`/dashboard/wallet/${order.settlementId}`)}
                  className="px-3 py-1.5 border border-primary text-primary rounded-lg text-xs font-medium hover:bg-[#EBF3FA] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t('wallet.orderDetailsBtn')}
                </button>
                <div className="text-right">
                  <p className="text-xs text-gray-400 mb-0.5">{t('wallet.orderValueLabel')}</p>
                  <p className="text-sm font-bold text-[#0C1A26]">{order.amount} {t('wallet.currency')}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {errorToast && <ErrorToast message={errorToast} onClose={() => setErrorToast('')} />}

      {/* Success popup */}
      <Portal>
        {showSuccessPopup && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl">
              <div className="text-center">
                <div className="w-16 h-16 flex items-center justify-center bg-green-100 rounded-full mx-auto mb-4">
                  <i className="ri-checkbox-circle-line text-4xl text-green-600"></i>
                </div>
                <h3 className="text-2xl font-bold mb-3 text-[#0C1A26]">
                  {t('wallet.successTitle')}
                </h3>
                <p className="text-gray-600 mb-6 leading-relaxed">
                  {t('wallet.successMsg')}
                </p>
                <button
                  onClick={() => setShowSuccessPopup(false)}
                  className="px-8 py-3 rounded-lg bg-primary text-white font-medium transition-all hover:opacity-90 whitespace-nowrap cursor-pointer w-full"
                >
                  {t('wallet.ok')}
                </button>
              </div>
            </div>
          </div>
        )}
      </Portal>
    </div>
  );
}
