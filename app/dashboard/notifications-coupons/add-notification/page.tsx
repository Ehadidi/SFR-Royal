'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Portal from '@/app/components/Portal';
import ErrorToast from '@/app/components/ErrorToast';
import UserMultiSelect from '@/app/components/UserMultiSelect';
import { useLocale } from '@/app/contexts/LocaleContext';
import { useApi } from '@/hooks/useApi';

export default function AddNotificationPage() {
  const router = useRouter();
  const { t } = useLocale();
  const { api } = useApi();
  const [formData, setFormData] = useState({
    title: '',
    body: '',
    target_type: 'all_users',
  });
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorToast, setErrorToast] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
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

    if (!formData.title.trim()) {
      newErrors.title = t('addNotification.errorTitleRequired');
    }

    if (!formData.body.trim()) {
      newErrors.body = t('addNotification.errorBodyRequired');
    }

    if (formData.target_type === 'selected_users' && selectedUserIds.length === 0) {
      newErrors.user_ids = t('addNotification.errorUserIdsRequired');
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
      body.append('title', formData.title);
      body.append('body', formData.body);
      body.append('target_type', formData.target_type);
      if (formData.target_type === 'selected_users') {
        selectedUserIds.forEach(id => body.append('user_ids[]', String(id)));
      }

      const result = await api.post<{ key: string; msg?: string }>('provider/send-users-notification', body);
      if (result.key === 'success') {
        setShowSuccessModal(true);
      } else {
        setErrorToast(result.msg || t('addNotification.errorSubmit'));
      }
    } catch (err) {
      setErrorToast(err instanceof Error ? err.message : t('addNotification.errorSubmit'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccessModal(false);
    router.push('/dashboard/notifications-coupons');
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-3xl font-bold text-[#0C1A26]">{t('addNotification.title')}</h1>
        <p className="text-gray-600 mt-1">{t('addNotification.subtitle')}</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <div className='flex items-center gap-3 mb-6'>
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
            <i className="ri-notification-3-line text-white text-lg"></i>
          </div>
          <h2 className="text-xl font-bold text-[#0C1A26]">{t('addNotification.formTitle')}</h2>
        </div>

        {/* Info Banner */}
        <div className="mb-6 p-4 bg-[#E8F4FD] border border-primary/20 rounded-lg flex items-start gap-3">
          <i className="ri-information-line text-primary text-xl mt-0.5"></i>
          <p className="text-primary text-sm font-medium text-right flex-1">
            {t('addNotification.infoBanner')}
          </p>
        </div>

        <div className="space-y-6">
          {/* عنوان الإشعار */}
          <div>
            <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
              {t('addNotification.titleLabel')} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              placeholder={t('addNotification.titlePlaceholder')}
              className={`w-full px-4 py-3 border ${errors.title ? 'border-red-500' : 'border-gray-200'} rounded-lg text-sm focus:outline-none focus:border-primary transition-colors text-right`}
            />
            {errors.title && <p className="text-red-500 text-xs mt-1 text-right">{errors.title}</p>}
          </div>

          {/* نص الإشعار */}
          <div>
            <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
              {t('addNotification.bodyLabel')} <span className="text-red-500">*</span>
            </label>
            <textarea
              name="body"
              value={formData.body}
              onChange={handleInputChange}
              placeholder={t('addNotification.bodyPlaceholder')}
              rows={4}
              className={`w-full px-4 py-3 border ${errors.body ? 'border-red-500' : 'border-gray-200'} rounded-lg text-sm focus:outline-none focus:border-primary transition-colors resize-none text-right`}
            />
            {errors.body && <p className="text-red-500 text-xs mt-1 text-right">{errors.body}</p>}
          </div>

          {/* الفئة المستهدفة */}
          <div>
            <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
              {t('addNotification.targetLabel')} <span className="text-red-500">*</span>
            </label>
            <select
              name="target_type"
              value={formData.target_type}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-primary transition-colors cursor-pointer text-right"
            >
              <option value="all_users">{t('addNotification.targetAll')}</option>
              <option value="selected_users">{t('addNotification.targetSelected')}</option>
            </select>
          </div>

          {/* تحديد المستخدمين */}
          {formData.target_type === 'selected_users' && (
            <div>
              <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
                {t('addNotification.usersLabel')} <span className="text-red-500">*</span>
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
        </div>
      </div>

      {/* Action button */}
      <div className="flex gap-3 justify-end">
        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="px-8 py-2.5 w-[300px] justify-center bg-primary text-white rounded-lg text-md font-medium hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isSubmitting ? (
            <>
              <i className="ri-loader-4-line animate-spin"></i>
              {t('addNotification.submitting')}
            </>
          ) : (
            t('addNotification.submit')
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
                {t('addNotification.successTitle')}
              </h3>
              <p className="text-gray-600 text-center mb-6">
                {t('addNotification.successMessage')}
              </p>
              <button
                onClick={handleSuccessClose}
                className="w-full px-4 py-3 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap"
              >
                {t('addNotification.backToNotifications')}
              </button>
            </div>
          </div>
        )}
      </Portal>

      {errorToast && <ErrorToast message={errorToast} onClose={() => setErrorToast('')} />}
    </div>
  );
}
