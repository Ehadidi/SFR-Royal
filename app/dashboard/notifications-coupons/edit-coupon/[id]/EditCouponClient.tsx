'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Portal from '@/app/components/Portal';
import ErrorToast from '@/app/components/ErrorToast';
import UserMultiSelect from '@/app/components/UserMultiSelect';
import { useLocale } from '@/app/contexts/LocaleContext';
import { useApi } from '@/hooks/useApi';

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

interface EditCouponClientProps {
  couponId: string;
}

export default function EditCouponClient({ couponId }: { couponId: string }) {
  const router = useRouter();
  const { t } = useLocale();
  const { api } = useApi();
  const [formData, setFormData] = useState({
    name: '',
    coupon_num: '',
    discount: '',
    target_type: 'all_users',
    start_date: '',
    end_date: '',
    status: 'available',
  });
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorToast, setErrorToast] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCouponData = async () => {
      try {
        const response = await api.get<{
          key: string;
          msg: string;
          data: {
            data: CouponData[];
          };
        }>('provider/coupons');

        if (response.data && response.data.data && Array.isArray(response.data.data)) {
          const coupon = response.data.data.find((c: CouponData) => c.id.toString() === couponId);

          if (coupon) {
            setFormData({
              name: coupon.name,
              coupon_num: coupon.coupon_num || '',
              discount: coupon.discount.toString(),
              target_type: coupon.target_type,
              start_date: coupon.start_date,
              end_date: coupon.end_date,
              status: coupon.status,
            });
            if (coupon.target_user_ids && coupon.target_user_ids.length > 0) {
              setSelectedUserIds(coupon.target_user_ids);
            }
          } else {
            setErrorToast(t('editCoupon.errorNotFound'));
          }
        }
        setLoading(false);
      } catch (error) {
        setErrorToast(t('editCoupon.errorLoadFailed'));
        setLoading(false);
      }
    };
    fetchCouponData();
  }, [couponId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (name === 'target_type' && value !== 'selected_users') {
      setSelectedUserIds([]);
    }
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = t('editCoupon.errorNameRequired');
    }

    if (!formData.discount || parseFloat(formData.discount) <= 0 || parseFloat(formData.discount) > 100) {
      newErrors.discount = t('editCoupon.errorDiscountInvalid');
    }

    if (!formData.start_date) {
      newErrors.start_date = t('editCoupon.errorStartDateRequired');
    }

    if (!formData.end_date) {
      newErrors.end_date = t('editCoupon.errorEndDateRequired');
    }

    if (formData.start_date && formData.end_date && formData.end_date <= formData.start_date) {
      newErrors.end_date = t('editCoupon.errorEndDateAfterStart');
    }

    if (formData.target_type === 'selected_users' && selectedUserIds.length === 0) {
      newErrors.user_ids = t('editCoupon.errorUserIdsRequired');
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      setErrorToast(Object.values(newErrors)[0]);
    }
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const body = new FormData();
      body.append('name', formData.name);
      if (formData.coupon_num) body.append('coupon_num', formData.coupon_num);
      body.append('discount', formData.discount);
      body.append('target_type', formData.target_type);
      if (formData.target_type === 'selected_users') {
        selectedUserIds.forEach(id => body.append('user_ids[]', String(id)));
      }
      body.append('start_date', formData.start_date);
      body.append('end_date', formData.end_date);
      body.append('status', formData.status);

      const result = await api.post<{ key: string; msg?: string }>(`provider/coupons/update/${couponId}`, body);
      if (result.key === 'success') {
        setShowSuccessModal(true);
      } else {
        setErrorToast(result.msg || t('editCoupon.errorSubmit'));
      }
    } catch (err) {
      setErrorToast(err instanceof Error ? err.message : t('editCoupon.errorSubmit'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccessModal(false);
    router.push('/dashboard/notifications-coupons');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-3xl font-bold text-[#0C1A26]">{t('editCoupon.title')}</h1>
        <p className="text-gray-600 mt-1">{t('editCoupon.subtitle')}</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <div className='flex items-center gap-3 mb-6'>
          <img src="/images/sale-tag.png" alt="coupon" className="w-8 h-8" />
          <h2 className="text-xl font-bold text-[#0C1A26]">{t('editCoupon.formTitle')}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* اسم العرض / الكوبون */}
          <div>
            <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
              {t('editCoupon.nameLabel')} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder={t('editCoupon.namePlaceholder')}
              className={`w-full px-4 py-3 border ${errors.name ? 'border-red-500' : 'border-gray-200'} rounded-lg text-sm focus:outline-none focus:border-primary transition-colors text-right`}
            />
            {errors.name && <p className="text-red-500 text-xs mt-1 text-right">{errors.name}</p>}
          </div>

          {/* كود الكوبون (اختياري) */}
          <div>
            <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
              {t('editCoupon.codeLabel')} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="coupon_num"
              value={formData.coupon_num}
              onChange={handleInputChange}
              placeholder={t('editCoupon.codePlaceholder')}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-primary transition-colors text-right"
            />
          </div>

          {/* نسبة الخصم */}
          <div>
            <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
              {t('editCoupon.discountLabel')} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="number"
                name="discount"
                value={formData.discount}
                onChange={handleInputChange}
                placeholder={t('editCoupon.discountPlaceholder')}
                min="0.01"
                max="100"
                step="0.01"
                className={`w-full px-4 py-3 border ${errors.discount ? 'border-red-500' : 'border-gray-200'} rounded-lg text-sm focus:outline-none focus:border-primary transition-colors text-right pr-12`}
              />
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
            </div>
            {errors.discount && <p className="text-red-500 text-xs mt-1 text-right">{errors.discount}</p>}
          </div>

          {/* الفئة المستهدفة */}
          <div>
            <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
              {t('editCoupon.targetLabel')} <span className="text-red-500">*</span>
            </label>
            <select
              name="target_type"
              value={formData.target_type}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-primary transition-colors cursor-pointer text-right"
            >
              <option value="all_users">{t('editCoupon.targetAll')}</option>
              <option value="selected_users">{t('editCoupon.targetSelected')}</option>
            </select>
          </div>

          {/* تحديد المستخدمين */}
          {formData.target_type === 'selected_users' && (
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
                {t('editCoupon.userIdsLabel')} <span className="text-red-500">*</span>
              </label>
              <UserMultiSelect
                selectedIds={selectedUserIds}
                onChange={(ids) => {
                  setSelectedUserIds(ids);
                  if (errors.user_ids) setErrors(prev => ({ ...prev, user_ids: '' }));
                }}
                error={!!errors.user_ids}
              />
              {errors.user_ids && <p className="text-red-500 text-xs mt-1 text-right">{errors.user_ids}</p>}
            </div>
          )}

          {/* تاريخ البداية */}
          <div>
            <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
              {t('editCoupon.startDateLabel')} <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="start_date"
              value={formData.start_date}
              onChange={handleInputChange}
              className={`w-full px-4 py-3 border ${errors.start_date ? 'border-red-500' : 'border-gray-200'} rounded-lg text-sm focus:outline-none focus:border-primary transition-colors cursor-pointer`}
            />
            {errors.start_date && <p className="text-red-500 text-xs mt-1 text-right">{errors.start_date}</p>}
          </div>

          {/* تاريخ النهاية */}
          <div>
            <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
              {t('editCoupon.endDateLabel')} <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="end_date"
              value={formData.end_date}
              onChange={handleInputChange}
              className={`w-full px-4 py-3 border ${errors.end_date ? 'border-red-500' : 'border-gray-200'} rounded-lg text-sm focus:outline-none focus:border-primary transition-colors cursor-pointer`}
            />
            {errors.end_date && <p className="text-red-500 text-xs mt-1 text-right">{errors.end_date}</p>}
          </div>
        </div>

        {/* حالة العرض */}
        <div className="mt-6">
          <label className="block text-lg font-bold text-[#0C1A26] mb-3 text-right">{t('editCoupon.statusLabel')}</label>
          <div className="flex gap-4">
            {[
              { value: 'available', label: t('editCoupon.statusActive') },
              { value: 'closed', label: t('editCoupon.statusInactive') },
            ].map((opt) => {
              const selected = formData.status === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, status: opt.value }))}
                  className={`flex items-center w-[150px] gap-2 px-6 py-3 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${selected
                      ? 'bg-[#B2D0E6] border-primary'
                      : 'bg-white border-gray-200 text-gray-700 hover:border-primary'
                    }`}
                >
                  <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selected ? 'border-primary' : 'border-gray-300'
                    }`}>
                    {selected && <span className="w-2.5 h-2.5 rounded-full bg-primary" />}
                  </span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3 justify-end">
        {/* <button
          onClick={() => router.back()}
          className="px-6 py-3 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 cursor-pointer whitespace-nowrap"
        >
          {t('editCoupon.cancel')}
        </button> */}
        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="px-8 py-2.5 w-[300px] justify-center bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isSubmitting ? (
            <>
              <i className="ri-loader-4-line animate-spin"></i>
              {t('editCoupon.submitting')}
            </>
          ) : (
            t('editCoupon.submit')
          )}
        </button>
      </div>

      {/* Success Modal */}
      <Portal>
        {showSuccessModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
                <i className="ri-check-line text-3xl text-green-600"></i>
              </div>
              <h3 className="text-xl font-bold text-[#0C1A26] text-center mb-2">
                {t('editCoupon.successTitle')}
              </h3>
              <p className="text-gray-600 text-center mb-6">
                {t('editCoupon.successMessage')}
              </p>
              <button
                onClick={handleSuccessClose}
                className="w-full px-4 py-3 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap"
              >
                {t('editCoupon.backToCoupons')}
              </button>
            </div>
          </div>
        )}
      </Portal>

      {errorToast && <ErrorToast message={errorToast} onClose={() => setErrorToast('')} />}
    </div>
  );
}
