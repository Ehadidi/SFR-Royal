'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApi } from '@/hooks/useApi';
import { useLocale } from '@/app/contexts/LocaleContext';
import Portal from '@/app/components/Portal';
import ErrorToast from '@/app/components/ErrorToast';

interface OrderItem {
  id: number;
  name: string;
  product_num: string | null;
  condition_text: string;
  category: string;
  content: string;
  image: string;
  qty: number;
  price: string;
  price_after_discount: string;
  options: string;
  total_price: string;
}

interface OrderDetail {
  id: number;
  order_num: string;
  status_text: string;
  type_text: string;
  status: number;
  pay_type_text: string;
  address_name: string | null;
  refused_reason: string | null;
  created_at_date: string;
  created_at_time: string;
  delivery_date: string | null;
  delivery_time: string | null;
  order_summary: {
    total_product: string;
    delivery_price: string;
    vat_tax_amount: string;
    total_price: string;
  };
  provider_answer: number;
  user: {
    id: number;
    name: string;
    image: string;
    phone: string;
  };
  items: OrderItem[];
  actions: {
    refuse_button: boolean;
    accept_button: boolean;
    on_way_button: boolean;
    finish_button: boolean;
    is_new: boolean;
    is_prepared: boolean;
    is_on_way: boolean;
  };
}

interface OrderDetailResponse {
  key: string;
  msg: string;
  data: OrderDetail;
}

interface OrderDetailsClientProps {
  orderId: string;
}

interface InvoiceItem {
  product_name: string;
  product_image: string;
  price: number;
  qty: number;
  total_price: number;
}

interface InvoiceData {
  order_num: string;
  provider: {
    id: number;
    name: string;
    image: string;
  };
  items: InvoiceItem[];
  invoice_details: {
    subtotal: number;
    vat_amount: number;
    vat_ratio: number;
    discount: number;
    delivery_price: number;
    total: number;
    currency: string;
  };
}

interface InvoiceResponse {
  key: string;
  msg: string;
  data: InvoiceData;
}

const STATUS_COLORS: Record<number, string> = {
  0: 'border border-primary text-primary',
  1: 'border border-[#B46900] text-[#B46900]',
  5: 'border border-[#EF4444] text-[#EF4444]',
  2: 'border border-primary text-primary',
  3: 'border border-[#0C9D61] text-[#0C9D61]',
};

export default function OrderDetailsClient({ orderId }: OrderDetailsClientProps) {
  const { api } = useApi();
  const { t } = useLocale();
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [errorToast, setErrorToast] = useState('');
  const [invoiceModalData, setInvoiceModalData] = useState<InvoiceData | null>(null);
  const [invoiceModalLoading, setInvoiceModalLoading] = useState(false);

  // Rate modal state
  const [showRateModal, setShowRateModal] = useState(false);
  const [selectedRating, setSelectedRating] = useState(0);
  const [rateAnswer, setRateAnswer] = useState('');
  const [rateLoading, setRateLoading] = useState(false);
  const [showRateSuccess, setShowRateSuccess] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get<OrderDetailResponse>(`/provider/orders/details/${orderId}`)
      .then((res) => setOrder(res.data))
      .catch(() => setError(t('orderDetails.loadError')))
      .finally(() => setLoading(false));
  }, [orderId]);

  const handleOpenInvoiceModal = async () => {
    setInvoiceModalLoading(true);
    setShowInvoiceModal(true);
    try {
      const res = await api.get<InvoiceResponse>(`/provider/orders/order-invoice/${orderId}`);
      setInvoiceModalData(res.data);
    } catch {
      setShowInvoiceModal(false);
    } finally {
      setInvoiceModalLoading(false);
    }
  };

  const handleDownloadInvoice = async () => {
    setInvoiceLoading(true);
    try {
      const inv = invoiceModalData ?? (await api.get<InvoiceResponse>(`/provider/orders/order-invoice/${orderId}`)).data;
      const currency = inv.invoice_details.currency;
      const base = window.location.origin;

      const itemsHtml = inv.items.map((item) => `
        <div class="book-item">
          <div class="book-info">
            <img src="${item.product_image}" alt="" class="book-img" onerror="this.style.display='none'" />
            <div>
              <div class="book-name">${item.product_name}</div>
              <div class="book-qty">x${item.qty}</div>
            </div>
          </div>
          <div class="book-price">${item.total_price} ${currency}</div>
        </div>
      `).join('');

      const html = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8" />
  <title>${t('orderDetails.invoiceModalTitle')} #${inv.order_num}</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#0C1A26;background:#fff}
    .page{max-width:600px;margin:0 auto;padding:0 0 32px}
    .header{text-align:center;padding:32px 24px 16px}
    .icon-wrap{width:56px;height:56px;background:rgba(45,100,139,.1);border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 12px}
    .icon-wrap img{width:32px;height:32px;object-fit:contain}
    .header h1{font-size:20px;font-weight:700;margin-bottom:4px}
    .header p{font-size:14px;color:#6b7280}
    .order-section{padding:4px 24px 4px;border-bottom:1px solid #f3f4f6}
    .row{display:flex;justify-content:space-between;align-items:center;padding:8px 0;font-size:14px}
    .lbl{color:#6b7280}
    .val{color:var(--primary);font-weight:600}
    .section{padding:16px 24px}
    .section.border-b{border-bottom:1px solid #f3f4f6}
    .sec-header{display:flex;align-items:center;gap:8px;margin-bottom:12px}
    .sec-header h2{font-size:14px;font-weight:700;color:#0C1A26}
    .sec-header img{width:16px;height:16px}
    .book-item{display:flex;justify-content:space-between;align-items:center;padding:8px 0}
    .book-info{display:flex;align-items:center;gap:12px}
    .book-img{width:48px;height:56px;border-radius:8px;object-fit:cover;flex-shrink:0}
    .book-name{font-size:14px;font-weight:600;color:#0C1A26}
    .book-qty{font-size:12px;color:#6b7280;margin-top:2px}
    .book-price{font-size:14px;font-weight:600;color:var(--primary)}
    .inv-row{display:flex;justify-content:space-between;padding:6px 0;font-size:14px}
    .inv-row .lbl{color:#6b7280}
    .inv-row .val{color:#374151}
    .total-row{display:flex;justify-content:space-between;padding:12px 0 4px;font-size:15px;border-top:1px dashed #e5e7eb;margin-top:8px}
    .total-row .lbl{font-weight:600;color:#0C1A26}
    .total-row .val{font-size:16px;font-weight:700;color:var(--primary)}
    @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
  </style>
</head>
<body>
<div class="page">
  <div class="header">
    <div class="icon-wrap"><img src="${base}/images/invoice-icon.png" alt="" /></div>
    <h1>${t('orderDetails.invoiceModalTitle')}</h1>
    <p>${t('orderDetails.invoiceModalSubtitle')}</p>
  </div>
  <div class="order-section">
    <div class="row"><span class="lbl">${t('orderDetails.invoiceModalOrderNum')}</span><span class="val">#${inv.order_num}</span></div>
  </div>
  <div class="section border-b">
    <div class="sec-header">
      <h2>${t('orderDetails.invoiceModalBooksSection')}</h2>
      <img src="${base}/images/note-icon.png" alt="" />
    </div>
    ${itemsHtml}
  </div>
  <div class="section">
    <div class="sec-header">
      <h2>${t('orderDetails.invoiceDetails')}</h2>
      <img src="${base}/images/note-icon.png" alt="" />
    </div>
    <div class="inv-row"><span class="lbl">${t('orderDetails.subtotal')}</span><span class="val">${inv.invoice_details.subtotal} ${currency}</span></div>
    <div class="inv-row"><span class="lbl">${t('orderDetails.invoiceModalTax')} (${inv.invoice_details.vat_ratio}%)</span><span class="val">${inv.invoice_details.vat_amount} ${currency}</span></div>
    <div class="inv-row"><span class="lbl">${t('orderDetails.discount')}</span><span class="val">${inv.invoice_details.discount} ${currency}</span></div>
    <div class="total-row"><span class="lbl">${t('orderDetails.total')}</span><span class="val">${inv.invoice_details.total} ${currency}</span></div>
  </div>
</div>
<script>window.onload=function(){window.print()}<\/script>
</body>
</html>`;

      const win = window.open('', '_blank');
      if (win) {
        win.document.write(html);
        win.document.close();
      }
    } catch {
    } finally {
      setInvoiceLoading(false);
    }
  };

  const handleAction = async (endpoint: string) => {
    setActionLoading(true);
    try {
      const formData = new FormData();
      const result = await api.post<{ key: string; msg?: string }>(endpoint, formData);
      if (result.key === 'success') {
        setShowSuccessPopup(true);
        const res = await api.get<OrderDetailResponse>(`/provider/orders/details/${orderId}`);
        setOrder(res.data);
      } else {
        setErrorToast(result.msg && result.msg.trim() !== '' ? result.msg : 'حدث خطأ في تنفيذ العملية');
      }
    } catch (error) {
      setErrorToast('حدث خطأ أثناء تنفيذ العملية');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRateSubmit = async () => {
    if (selectedRating === 0) return;
    setRateLoading(true);
    try {
      const formData = new FormData();
      formData.append('order_id', orderId);
      formData.append('rate', String(selectedRating));
      formData.append('answer', rateAnswer);
      const result = await api.post<{ key: string; msg?: string }>('/provider/orders/rate-order-answer', formData);
      if (result.key === 'success') {
        setShowRateModal(false);
        setSelectedRating(0);
        setRateAnswer('');
        // Update local state to hide the rate button
        setOrder(prev => prev ? { ...prev, provider_answer: 1 } : prev);
        setShowRateSuccess(true);
      } else {
        setErrorToast(result.msg && result.msg.trim() !== '' ? result.msg : 'حدث خطأ في إرسال التقييم');
      }
    } catch {
      setErrorToast('حدث خطأ أثناء إرسال التقييم');
    } finally {
      setRateLoading(false);
    }
  };

  const getRatingLabel = (rating: number): string => {
    const labels: Record<number, string> = {
      1: t('orderDetails.rate1'),
      2: t('orderDetails.rate2'),
      3: t('orderDetails.rate3'),
      4: t('orderDetails.rate4'),
      5: t('orderDetails.rate5'),
    };
    return labels[rating] || '';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ri-error-warning-line text-3xl text-gray-400"></i>
          </div>
          <p className="text-gray-500 text-lg">{error || t('orderDetails.notFound')}</p>
          <Link
            href="/dashboard/orders"
            className="inline-block mt-4 text-primary hover:text-primary/80 font-medium cursor-pointer"
          >
            {t('orderDetails.backToOrders')}
          </Link>
        </div>
      </div>
    );
  }

  const statusColor = STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-700';

  return (
    <div className="space-y-6">
      {/* Page title */}
      <div className="text-right">
        <h1 className="text-3xl font-bold text-[#0C1A26]">{t('orderDetails.title')}</h1>
        <p className="text-gray-500 mt-1 text-sm">{t('orderDetails.subtitle')}</p>
      </div>

      {/* Order header banner */}
      <div className="bg-secondary rounded-xl border border-gray-100 px-6 py-4 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#0C1A26]">{t('orderDetails.orderLabel')} #{order.order_num}</h2>
          <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
            <img src="/images/calender-icon.png" alt="" className="w-4 h-4" />
            {order.created_at_date}
          </p>
        </div>
        <span className={`px-4 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap ${statusColor}`}>
          {order.status_text}
        </span>
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Right: items + customer + payment */}
        <div className="lg:col-span-2 space-y-4">

          {/* Items */}
          {order.items.map((item) => (
            <div key={item.id} className="bg-white rounded-xl border border-gray-100 p-5 flex items-start gap-4">
              <img
                src={item.image}
                alt={item.name}
                className="w-20 h-24 object-cover rounded-lg flex-shrink-0"
                onError={(e) => { const t = e.target as HTMLImageElement; t.onerror = null; t.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="80" height="96" viewBox="0 0 80 96"%3E%3Crect width="80" height="96" fill="%23EEF4F9" rx="8"/%3E%3Ctext x="40" y="52" text-anchor="middle" font-size="28" fill="%232D648B"%3E📚%3C/text%3E%3C/svg%3E'; }}
              />
              <div className="flex-1 text-right">
                <h3 className="text-base font-bold text-[#0C1A26] mb-1">{item.name}</h3>
                {item.content && (
                  <p className="text-sm text-gray-500 mb-2">
                    <img src="/images/user-icon.png" alt="" className="w-4 h-4 inline ml-1" />
                    {item.content}
                  </p>
                )}
                <span className="inline-block px-3 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                  {item.category}
                </span>
                <div className="mt-3 flex items-center justify-end gap-4">
                  <span className="text-sm text-gray-500">{t('orderDetails.quantity')}: {item.qty}</span>
                  <span className="text-sm font-semibold text-[#0C1A26]">{item.price} {t('orderDetails.currency')}</span>
                </div>
              </div>
            </div>
          ))}

          {/* Customer info */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="">
                <img src="/images/user-icon.png" alt="" className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-[#0C1A26]">{t('orderDetails.customerInfo')}</h2>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">{t('orderDetails.name')}</p>
              <p className="text-base font-semibold text-[#0C1A26]">{order.user.name}</p>
            </div>
          </div>

          {/* Payment method */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="">
                <img src="/images/payment-icon.png" alt="" className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-[#0C1A26]">{t('orderDetails.paymentMethod')}</h2>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">{t('orderDetails.paymentMethodUsed')}</p>
              <p className="text-base font-semibold text-[#0C1A26]">{order.pay_type_text}</p>
            </div>
          </div>

          {/* Actions */}
          {(order.actions.accept_button || order.actions.refuse_button) && (
            <div className="bg-white rounded-xl border border-gray-100 p-5 flex gap-3">
              {order.actions.accept_button && (
                <button
                  onClick={() => handleAction(`/provider/orders/accept/${orderId}`)}
                  disabled={actionLoading}
                  className="w-40 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/80 transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {actionLoading && <i className="ri-loader-4-line animate-spin"></i>}
                  {t('orderDetails.acceptOrder')}
                </button>
              )}
              {order.actions.refuse_button && (
                <button
                  onClick={() => handleAction(`/provider/orders/refuse/${orderId}`)}
                  disabled={actionLoading}
                  className="w-40 py-2.5 bg-red-50 text-red-600 border border-red-200 rounded-xl text-sm font-semibold hover:bg-red-100 transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <i className="ri-close-line"></i>
                  {t('orderDetails.refuseOrder')}
                </button>
              )}
            </div>
          )}

          {/* On Way button */}
          {order.actions.on_way_button && (
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <button
                onClick={() => handleAction(`/provider/orders/on-way/${orderId}`)}
                disabled={actionLoading}
                className="w-44 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/80 transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {actionLoading && <i className="ri-loader-4-line animate-spin"></i>}
                {t('orderDetails.onWayOrder')}
              </button>
            </div>
          )}

          {/* Finish button */}
          {order.actions.finish_button && (
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <button
                onClick={() => handleAction(`/provider/orders/finish/${orderId}`)}
                disabled={actionLoading}
                className="w-44 py-2.5 bg-[#0C9D61] text-white rounded-xl text-sm font-semibold hover:bg-[#0a7d4d] transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {actionLoading && <i className="ri-loader-4-line animate-spin"></i>}
                {t('orderDetails.finishOrder')}
              </button>
            </div>
          )}

          {/* Rate button - show when order is finished and provider hasn't answered */}
          {order.status === 3 && order.provider_answer === 0 && (
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <button
                onClick={() => setShowRateModal(true)}
                className="w-44 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/80 transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <i className="ri-star-line"></i>
                {t('orderDetails.rateOrder')}
              </button>
            </div>
          )}
        </div>

        {/* Left sidebar: invoice */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            {/* Header */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <img src="/images/note-icon.png" alt="" className="w-4 h-4" />
                <h2 className="text-base font-bold text-[#0C1A26]">{t('orderDetails.invoiceDetails')}</h2>
              </div>
              <button onClick={handleOpenInvoiceModal} className="cursor-pointer">
                <i className="ri-eye-line text-xl text-amber-500"></i>
              </button>
            </div>

            {/* Rows */}
            <div className="text-sm">
              <div className="flex items-center justify-between py-1">
                <span className="text-gray-500">{t('orderDetails.subtotal')}</span>
                <span className="font-medium text-[#0C1A26]">{order.order_summary.total_product} {t('orderDetails.currency')}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-gray-500">{t('orderDetails.tax')}</span>
                <span className="font-medium text-[#0C1A26]">{order.order_summary.vat_tax_amount} {t('orderDetails.currency')}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-gray-500">{t('orderDetails.discount')}</span>
                <span className="font-medium text-[#0C1A26]">{order.order_summary.delivery_price} {t('orderDetails.currency')}</span>
              </div>
              <div className="flex items-center justify-between pt-1 mt-1 border-t border-dashed border-gray-200">
                <span className="text-sm text-gray-500">{t('orderDetails.total')}</span>
                <span className="text-base font-bold text-primary">{order.order_summary.total_price} {t('orderDetails.currency')}</span>
              </div>
            </div>

            <button
              onClick={handleDownloadInvoice}
              disabled={invoiceLoading}
              className="w-full mt-5 flex items-center justify-center gap-2 py-1 bg-white border border-primary rounded-md text-sm font-medium text-primary hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-60"
            >
              {invoiceLoading
                ? <i className="ri-loader-4-line animate-spin text-primary"></i>
                : <i className="ri-download-2-line text-primary"></i>
              }
              {t('orderDetails.downloadInvoice')}
            </button>
          </div>

          {order.refused_reason && (
            <div className="bg-[#FEF2F2] rounded-xl border border-red-100 p-5">
              <div className="flex items-start gap-2 justify-end">
                <div className="text-right">
                  <h3 className="text-sm font-bold text-red-500 mb-1">{t('orderDetails.cancellationReason')}</h3>
                  <p className="text-xs text-gray-600">{order.refused_reason}</p>
                </div>
                <i className="ri-close-circle-line text-red-500 text-lg mt-0.5"></i>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Invoice preview modal */}
      <Portal>
        {showInvoiceModal && (
          invoiceModalLoading ? (
            <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
              <div className="bg-white rounded-2xl p-10 flex flex-col items-center gap-3">
                <i className="ri-loader-4-line animate-spin text-3xl text-primary"></i>
                <span className="text-sm text-gray-500">{t('orderDetails.invoiceModalLoading')}</span>
              </div>
            </div>
          ) : invoiceModalData ? (
            <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowInvoiceModal(false)}>
              <div className="bg-white rounded-2xl w-full max-w-2xl shadow-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
                {/* Scrollable body */}
                <div className="overflow-y-auto max-h-[85vh]">
                  {/* Header */}
                  <div className="text-center pt-8 pb-4 px-6">
                    <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                      <img src="/images/invoice-icon.png" alt="Invoice" className="w-8 h-8 object-contain" />
                    </div>
                    <h2 className="text-xl font-bold text-[#0C1A26] mb-1">{t('orderDetails.invoiceModalTitle')}</h2>
                    <p className="text-sm text-gray-500">{t('orderDetails.invoiceModalSubtitle')}</p>
                  </div>

                  {/* Order numbers */}
                  <div className="px-6 pb-2 border-b border-gray-100">
                    <div className="flex items-center justify-between py-2 text-sm">
                      <span className="text-gray-500">{t('orderDetails.invoiceModalOrderNum')}</span>
                      <span className="text-primary font-semibold">#{invoiceModalData.order_num}</span>
                    </div>
                    {/* <div className="flex items-center justify-between py-2 text-sm">
                    <span className="text-gray-500">رقم الفاتورة</span>
                    <span className="text-primary font-semibold">#{invoiceModalData.order_num}</span>
                  </div> */}
                  </div>

                  {/* Books section */}
                  <div className="px-6 py-4 border-b border-gray-100">
                    <div className="flex items-center gap-2 mb-3">
                      <h3 className="text-sm font-bold text-[#0C1A26]">{t('orderDetails.invoiceModalBooksSection')}</h3>
                      <img src="/images/note-icon.png" alt="Note" className="w-4 h-4" />
                    </div>
                    {invoiceModalData.items.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between py-2">
                        <div className="flex items-center gap-3">
                          <img
                            src={item.product_image}
                            alt={item.product_name}
                            className="w-12 h-14 rounded-lg object-cover flex-shrink-0"
                            onError={(e) => { const t = e.target as HTMLImageElement; t.onerror = null; t.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="48" height="56" viewBox="0 0 48 56"%3E%3Crect width="48" height="56" fill="%23EEF4F9" rx="6"/%3E%3C/svg%3E'; }}
                          />
                          <div className="text-right">
                            <p className="text-sm font-semibold text-[#0C1A26]">{item.product_name}</p>
                            <p className="text-xs text-gray-500 mt-0.5">x{item.qty}</p>
                          </div>
                        </div>
                        <span className="text-sm font-semibold text-primary">{item.total_price} {invoiceModalData.invoice_details.currency}</span>
                      </div>
                    ))}
                  </div>

                  {/* Invoice details */}
                  <div className="px-6 py-4">
                    <div className="flex items-center gap-2 mb-3">
                      <h3 className="text-sm font-bold text-[#0C1A26]">{t('orderDetails.invoiceDetails')}</h3>
                      <img src="/images/note-icon.png" alt="Note" className="w-4 h-4" />
                    </div>
                    <div className="text-sm space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">{t('orderDetails.subtotal')}</span>
                        <span className="text-gray-600">{invoiceModalData.invoice_details.subtotal} {invoiceModalData.invoice_details.currency}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">{t('orderDetails.invoiceModalTax')} ({invoiceModalData.invoice_details.vat_ratio}%)</span>
                        <span className="text-gray-600">{invoiceModalData.invoice_details.vat_amount} {invoiceModalData.invoice_details.currency}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">{t('orderDetails.discount')}</span>
                        <span className="text-gray-600">{invoiceModalData.invoice_details.discount} {invoiceModalData.invoice_details.currency}</span>
                      </div>
                      <div className="flex items-center justify-between border-t border-dashed border-gray-200 pt-3 mt-2">
                        <span className="text-sm font-semibold text-[#0C1A26]">{t('orderDetails.total')}</span>
                        <span className="text-base font-bold text-primary">{invoiceModalData.invoice_details.total} {invoiceModalData.invoice_details.currency}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="px-6 py-4 border-t border-gray-100 flex gap-2">
                  <button
                    onClick={() => setShowInvoiceModal(false)}
                    className="flex-1 py-2.5 bg-[#D5E6F4] text-gray-600 rounded-md text-sm font-medium hover:bg-gray-200 transition-colors cursor-pointer"
                  >
                    {t('orderDetails.invoiceModalBackToHome')}
                  </button>
                  <button
                    onClick={() => { setShowInvoiceModal(false); router.push('/dashboard/orders'); }}
                    className="flex-1 py-2.5 bg-primary text-white rounded-md text-sm font-medium hover:bg-primary/80 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <i className="ri-file-list-line text-base"></i>
                    {t('orderDetails.invoiceModalGoToOrders')}
                  </button>
                  <button
                    onClick={() => { setShowInvoiceModal(false); handleDownloadInvoice(); }}
                    disabled={invoiceLoading}
                    className="flex-1 py-2.5 bg-white border border-primary text-primary rounded-md text-sm font-medium hover:bg-gray-50 transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    <i className="ri-download-2-line text-primary"></i>
                    {t('orderDetails.invoiceModalDownloadPdf')}
                  </button>
                </div>
              </div>
            </div>
          ) : null
        )}
      </Portal>

      {errorToast && <ErrorToast message={errorToast} onClose={() => setErrorToast('')} />}

      {/* Rate Order Modal */}
      <Portal>
        {showRateModal && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowRateModal(false)}>
            <div className="bg-white rounded-2xl w-full max-w-md p-8 shadow-xl text-center" onClick={(e) => e.stopPropagation()}>
              {/* Header with star icon */}
              <div className='flex items-center gap-3 mb-3 justify-center'>
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <i className="ri-star-fill text-xl text-primary"></i>
                </div>
                <h3 className="text-xl font-bold text-[#0C1A26]">{t('orderDetails.rateModalTitle')}</h3>
              </div>
              <p className="text-gray-500 text-sm mb-6">{t('orderDetails.rateModalSubtitle')}</p>

              {/* 5 interactive stars */}
              <div className="flex items-center justify-center gap-2 mb-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setSelectedRating(star)}
                    className="text-4xl transition-transform hover:scale-110 cursor-pointer"
                  >
                    <i className={`ri-star-${selectedRating >= star ? 'fill' : 'line'} text-yellow-400`}></i>
                  </button>
                ))}
              </div>

              {/* Rating label */}
              {selectedRating > 0 && (
                <p className="text-sm font-medium text-primary mb-4">{getRatingLabel(selectedRating)}</p>
              )}

              {/* Answer textarea */}
              <div className="w-full mb-6">
                <textarea
                  value={rateAnswer}
                  onChange={(e) => setRateAnswer(e.target.value)}
                  placeholder={t('orderDetails.rateAnswerPlaceholder')}
                  className="w-full p-3 border border-gray-200 rounded-lg text-sm resize-none focus:outline-none focus:border-primary transition-colors"
                  rows={3}
                />
              </div>

              {/* Action buttons */}
              <div className="flex gap-3">
                <button
                  onClick={handleRateSubmit}
                  disabled={selectedRating === 0 || rateLoading}
                  className="flex-1 py-2 bg-primary text-white rounded-md font-medium hover:bg-primary/80 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {rateLoading && <i className="ri-loader-4-line animate-spin"></i>}
                  {t('orderDetails.rateSubmit')}
                </button>
                <button
                  onClick={() => { setShowRateModal(false); setSelectedRating(0); }}
                  className="w-28 py-2 border border-gray-200 text-gray-700 rounded-md font-medium hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  {t('orderDetails.rateCancel')}
                </button>
              </div>
            </div>
          </div>
        )}
      </Portal>

      {/* Rate Success popup */}
      <Portal>
        {showRateSuccess && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-sm p-8 shadow-xl text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary flex items-center justify-center">
                <i className="ri-check-line text-3xl text-white"></i>
              </div>
              <h3 className="text-xl font-bold text-[#0C1A26] mb-2">{t('orderDetails.rateSuccessTitle')}</h3>
              <p className="text-gray-500 text-sm mb-6">{t('orderDetails.rateSuccessMsg')}</p>
              <button
                onClick={() => setShowRateSuccess(false)}
                className="w-full py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/80 transition-colors cursor-pointer"
              >
                {t('orderDetails.ok')}
              </button>
            </div>
          </div>
        )}
      </Portal>

      {/* Success popup */}
      <Portal>
        {showSuccessPopup && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-sm p-8 shadow-xl text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary flex items-center justify-center">
                <i className="ri-check-line text-3xl text-white"></i>
              </div>
              <h3 className="text-xl font-bold text-[#0C1A26] mb-2">{t('orderDetails.successTitle')}</h3>
              <p className="text-gray-500 text-sm mb-6">{t('orderDetails.successMsg')}</p>
              <button
                onClick={() => setShowSuccessPopup(false)}
                className="w-full py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/80 transition-colors cursor-pointer"
              >
                {t('orderDetails.ok')}
              </button>
            </div>
          </div>
        )}
      </Portal>
    </div>
  );
}
