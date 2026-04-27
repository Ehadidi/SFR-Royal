'use client';

import { useState, useEffect } from 'react';
import Portal from '@/app/components/Portal';
import ErrorToast from '@/app/components/ErrorToast';
import { useApi } from '@/hooks/useApi';
import { useLocale } from '@/app/contexts/LocaleContext';

interface Rate {
  id: number;
  rate: number;
  comment: string;
  user_name: string;
  user_image: string | null;
  book_name: string | null;
  book_image: string | null;
  answer: string | null;
  date: string;
  is_reported: boolean;
}

interface RatesResponse {
  key: string;
  msg: string;
  data: {
    rates_count: number;
    avg_rate: string;
    rates: {
      pagination: {
        total_items: number;
        total_pages: number;
        current_page: number;
        next_page_url: string;
        perv_page_url: string;
      };
      data: Rate[];
    };
  };
}

interface ReportReason {
  id: number;
  name: string;
}

interface ReportReasonsResponse {
  key: string;
  msg: string;
  data: ReportReason[];
}

export default function ReviewsPage() {
  const { api } = useApi();
  const { t } = useLocale();

  const [rates, setRates] = useState<Rate[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showReportPopup, setShowReportPopup] = useState(false);
  const [selectedRate, setSelectedRate] = useState<Rate | null>(null);
  const [reasonId, setReasonId] = useState<number | ''>('');
  const [reportComment, setReportComment] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const [errorToast, setErrorToast] = useState('');
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [reportReasons, setReportReasons] = useState<ReportReason[]>([]);

  const fetchRates = (page: number) => {
    setLoading(true);
    setError('');
    api
      .get<RatesResponse>('/provider/provider-rates', { query: { page } })
      .then((res) => {
        setRates(res.data.rates.data);
        setTotalPages(res.data.rates.pagination.total_pages);
      })
      .catch(() => setError(t('reviews.loadError')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchRates(currentPage);
    fetchReportReasons();
  }, [currentPage]);

  const fetchReportReasons = () => {
    api
      .get<ReportReasonsResponse>('/report-reasons')
      .then((res) => {
        if (res.key === 'success' && res.data && Array.isArray(res.data)) {
          setReportReasons(res.data);
        }
      })
      .catch((err) => {
        console.error('Failed to fetch report reasons:', err);
      });
  };

  const handleOpenReport = (rate: Rate) => {
    setSelectedRate(rate);
    setReasonId('');
    setReportComment('');
    setShowReportPopup(true);
  };

  const handleSubmitReport = async () => {
    if (!selectedRate || reasonId === '') return;
    setReportLoading(true);
    try {
      const formData = new FormData();
      formData.append('rate_id', selectedRate.id.toString());
      formData.append('reason_id', reasonId.toString());
      if (reportComment.trim()) {
        formData.append('comment', reportComment);
      }

      const res = await api.post<{ key: string; msg: string }>(
        '/provider/provider-rates/report',
        formData
      );
      if (res.key === 'success') {
        setShowReportPopup(false);
        setShowSuccessToast(true);
        setTimeout(() => setShowSuccessToast(false), 4000);
        fetchRates(currentPage);
      } else {
        setErrorToast(res.msg || t('reviews.reportFailed'));
      }
    } catch {
      setErrorToast(t('reviews.reportFailed'));
    } finally {
      setReportLoading(false);
    }
  };

  const renderStars = (rating: number) => (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <i
          key={star}
          className={`${star <= rating ? 'ri-star-fill' : 'ri-star-line'} text-base text-yellow-400`}
        />
      ))}
    </div>
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-24">
        <p className="text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="text-right">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0C1A26]">{t('reviews.title')}</h1>
        <p className="text-gray-500 mt-1 text-sm">{t('reviews.subtitle')}</p>
      </div>

      {/* Section heading */}
      <div className="text-right">
        <h2 className="text-xl font-bold text-[#0C1A26]">{t('reviews.sectionTitle')}</h2>
      </div>

      {/* Reviews list */}
      {rates.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
          <div className="w-16 h-16 flex items-center justify-center bg-gray-50 rounded-full mx-auto mb-4">
            <i className="ri-chat-3-line text-3xl text-gray-400"></i>
          </div>
          <h3 className="text-xl font-semibold text-[#0C1A26] mb-2">{t('reviews.empty')}</h3>
          <p className="text-gray-500">{t('reviews.emptySubtitle')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {rates.map((rate) => (
            <div key={rate.id} className="bg-white rounded-xl border border-gray-100 p-5">
              {/* Top row: user info (right) + date (left) */}
              <div className="flex items-start justify-between mb-3">
                {/* User info — right side */}
                <div className="flex items-center gap-3">
                {rate.user_image ? (
                    <img
                      src={rate.user_image}
                      alt={rate.user_name}
                      className="w-11 h-11 rounded-full object-cover flex-shrink-0"
                      onError={(e) => {
                        const el = e.target as HTMLImageElement;
                        el.onerror = null;
                        el.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                      <i className="ri-user-3-line text-xl text-gray-500"></i>
                    </div>
                  )}
                  <div className="text-right">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-sm font-semibold text-[#0C1A26]">{rate.user_name}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {renderStars(rate.rate)}
                      <span className="text-sm font-bold text-[#0C1A26]">{rate.rate}.0</span>
                    </div>
                  </div>
                </div>
                {/* Date — far left */}
                <span className="text-xs text-gray-400 mt-1">{rate.date}</span>
              </div>

              {/* Comment */}
              <p className="text-sm text-gray-600 leading-relaxed text-right mb-3">
                {rate.comment}
              </p>

              {/* Book info + Report button row */}
              <div className="flex items-center justify-end">
                {/* Report button — left */}
                {!rate.is_reported ? (
                  <button
                    onClick={() => handleOpenReport(rate)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <i className="ri-flag-line text-sm"></i>
                    {t('reviews.reportBtn')}
                  </button>
                ) : <span />}

                {/* Book info — right */}
                {rate.book_name && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">{rate.book_name}</span>
                    {rate.book_image && (
                      <img
                        src={rate.book_image}
                        alt={rate.book_name}
                        className="w-8 h-10 rounded object-cover flex-shrink-0"
                        onError={(e) => { const el = e.target as HTMLImageElement; el.onerror = null; el.style.display = 'none'; }}
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1 py-2">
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
              className={`w-8 h-8 flex items-center justify-center rounded text-sm font-medium cursor-pointer transition-colors ${p === currentPage ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-100'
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

      {/* Report popup */}
      <Portal>
        {showReportPopup && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-3xl w-full p-6">
              <div className="flex items-center mb-6">
                <img src="/images/red-flag-icon.png" className="w-8 h-8 ml-2" alt="red flag" />
                <h3 className="text-xl font-bold text-red-500">{t('reviews.reportTitle')}</h3>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
                  {t('reviews.reportReasonLabel')} *
                </label>
                <select
                  value={reasonId}
                  onChange={(e) => setReasonId(Number(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer text-right"
                >
                  <option value="">{t('reviews.reportReasonPlaceholder')}</option>
                  {reportReasons.map((reason) => (
                    <option key={reason.id} value={reason.id}>{reason.name}</option>
                  ))}
                </select>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
                  {t('reviews.reportNoteLabel')}
                </label>
                <textarea
                  value={reportComment}
                  onChange={(e) => setReportComment(e.target.value)}
                  rows={4}
                  placeholder={t('reviews.reportNotePlaceholder')}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none text-right"
                />
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={handleSubmitReport}
                  disabled={reasonId === '' || reportLoading}
                  className="w-72 bg-red-500 text-white px-6 py-2 h-[45px] rounded-lg font-medium hover:bg-primary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
                >
                  {reportLoading && <i className="ri-loader-4-line animate-spin"></i>}
                  {t('reviews.reportSubmit')}
                </button>
                                <button
                  onClick={() => setShowReportPopup(false)}
                  className="px-6 py-2 bg-[#D5E6F4] border border-[#D5E6F4] h-[45px] text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t('reviews.cancel')}
                </button>
              </div>
            </div>
          </div>
        )}
      </Portal>

      {/* Toasts */}
      {errorToast && <ErrorToast message={errorToast} onClose={() => setErrorToast('')} />}

      {showSuccessToast && (
        <Portal>
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-green-600 text-white px-6 py-3 rounded-xl shadow-lg flex items-center gap-3 z-[200]">
            <i className="ri-check-line text-xl"></i>
            <span className="text-sm font-medium">{t('reviews.reportSuccess')}</span>
          </div>
        </Portal>
      )}
    </div>
  );
}
