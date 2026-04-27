'use client';

import { useState } from 'react';
import Portal from '@/app/components/Portal';
import ErrorToast from '@/app/components/ErrorToast';
import { useLocale } from '@/app/contexts/LocaleContext';
import { useApi } from '@/hooks/useApi';

export default function SupportPage() {
  const { t } = useLocale();
  const { api } = useApi();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [errorToast, setErrorToast] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ subject?: string; message?: string }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { subject?: string; message?: string } = {};

    if (!subject.trim()) errors.subject = t('support.subjectRequired');
    if (!message.trim()) errors.message = t('support.messageRequired');

    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }

    setLoading(true);
    try {
      const res = await api.post<{ key: string; msg: string }>(
        '/provider/send-contact-us-message',
        { title: subject, subject: message }
      );
      if (res.key === 'success') {
        setShowSuccessPopup(true);
        setSubject('');
        setMessage('');
      } else {
        setErrorToast(res.msg || t('support.sendFailed'));
      }
    } catch {
      setErrorToast(t('support.sendFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0C1A26] mb-2">
          {t('support.title')}
        </h1>
        <p className="text-gray-600 text-sm sm:text-base">
          {t('support.subtitle')}
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 flex items-center justify-center bg-primary/10 rounded-full">
            <i className="ri-customer-service-2-line text-2xl text-primary"></i>
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#0C1A26]">{t('support.cardTitle')}</h2>
            <p className="text-sm text-gray-500">{t('support.cardSubtitle')}</p>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-6">
          <div className="flex gap-3">
            <div className="w-5 h-5 flex items-center justify-center">
              <i className="ri-information-line text-lg text-blue-600"></i>
            </div>
            <p className="text-sm text-blue-800">
              {t('support.infoText')}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
              {t('support.subjectLabel')} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (fieldErrors.subject) setFieldErrors((prev) => ({ ...prev, subject: undefined }));
                }}
                placeholder={t('support.subjectPlaceholder')}
                className={`w-full pr-10 pl-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-right placeholder:text-gray-400 ${fieldErrors.subject ? 'border-red-400 bg-red-50' : 'border-gray-200'}`}
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                <i className="ri-edit-line text-base"></i>
              </div>
            </div>
            {fieldErrors.subject && (
              <p className="text-red-500 text-sm mt-1.5 text-right flex items-center justify-end gap-1">
                <span>{fieldErrors.subject}</span>
                <i className="ri-error-warning-line"></i>
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
              {t('support.messageLabel')} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <textarea
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (fieldErrors.message) setFieldErrors({});
                }}
                placeholder={t('support.messagePlaceholder')}
                rows={8}
                className={`w-full h-[100px] pr-10 pl-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none text-right placeholder:text-gray-400 ${fieldErrors.message ? 'border-red-400 bg-red-50' : 'border-gray-200'}`}
              />
              <div className="absolute right-3 top-4 text-gray-400 pointer-events-none">
                <i className="ri-message-3-line text-base"></i>
              </div>
            </div>
            {fieldErrors.message && (
              <p className="text-red-500 text-sm mt-1.5 text-right flex items-center justify-end gap-1">
                <span>{fieldErrors.message}</span>
                <i className="ri-error-warning-line"></i>
              </p>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="w-[300px] bg-primary text-white py-2 rounded-lg font-medium hover:bg-primary/80 transition-all whitespace-nowrap cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && <i className="ri-loader-4-line animate-spin"></i>}
              {t('support.sendBtn')}
            </button>
          </div>

        </form>
      </div>

      {errorToast && <ErrorToast message={errorToast} onClose={() => setErrorToast('')} />}

      <Portal>
        {showSuccessPopup && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 animate-[scale-in_0.2s_ease-out]">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 flex items-center justify-center bg-green-100 rounded-full mb-4">
                  <i className="ri-checkbox-circle-line text-4xl text-green-600"></i>
                </div>

                <h3 className="text-2xl font-bold text-[#0C1A26] mb-3">
                  {t('support.successTitle')}
                </h3>

                <p className="text-gray-600 mb-6">
                  {t('support.successMsg')}
                </p>

                <button
                  onClick={() => setShowSuccessPopup(false)}
                  className="bg-primary w-full text-white px-8 py-3 rounded-lg font-medium hover:bg-primary/80 transition-all whitespace-nowrap cursor-pointer"
                >
                  {t('support.back')}
                </button>
              </div>
            </div>
          </div>
        )}
      </Portal>
    </div>
  );
}
