'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthInput from './components/AuthInput';
import { useLocale } from '../contexts/LocaleContext';
import { ApiError } from '@/lib/api-client';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '../contexts/AuthContext';
import { getFCMToken } from '@/lib/firebase';

interface LoginResponse {
  key?: string;
  msg?: string;
  token?: string;
  data?: {
    token?: string;
    access_token?: string;
  };
}

const normalizeSaudiPhone = (value: string) => {
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('966')) return digits.slice(3);
  if (digits.startsWith('0')) return digits.slice(1);
  return digits;
};

export default function LoginForm() {
  const router = useRouter();
  const { api } = useApi();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    phone: '',
    password: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ phone?: string; password?: string }>({});
  const { t } = useLocale();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldErrors({});

    const newFieldErrors: { phone?: string; password?: string } = {};
    
    const phone = normalizeSaudiPhone(formData.phone);
    if (!phone) {
      newFieldErrors.phone = t('auth.errorPhoneRequired');
    } else if (phone.length < 9 || phone.length > 10) {
      newFieldErrors.phone = t('auth.errorPhoneInvalid');
    }
    if (!formData.password.trim()) {
      newFieldErrors.password = t('auth.errorPasswordRequired');
    } else if (formData.password.length < 6) {
      newFieldErrors.password = t('auth.errorPasswordMinLength');
    }
    if (Object.keys(newFieldErrors).length) {
      setFieldErrors(newFieldErrors);
      return;
    }

    try {
      setIsSubmitting(true);

      // Get FCM token for device_id
      const fcmToken = await getFCMToken();

      const payload = new FormData();
      payload.append('country_code', '966');
      payload.append('phone', phone);
      payload.append('password', formData.password);
      // console.log('fcmToken', fcmToken);
      payload.append('device_id', fcmToken);
      payload.append('device_type', 'web');

      const result = await api.postPublic<LoginResponse>('/provider/sign-in', payload);

      if (result.key === 'success') {
        const token = result?.data?.token || result?.data?.access_token || result?.token || '';
        if (token && result.data) {
          login(result.data as any, token);
        }
        router.push('/dashboard');
        return;
      }

      if (result.key === 'needActive') {
        router.push(`/auth/verify-otp?phone=${encodeURIComponent(phone)}&source=registration`);
        return;
      }

      setErrorMessage(result.msg || t('auth.loginInvalidCredentials'));
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message || t('auth.loginRequestFailed'));
      } else {
        setErrorMessage(t('auth.loginNetworkError'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg">
      <div className="space-y-2">
        <AuthInput
          label={t('auth.phone')}
          type="tel"
          placeholder={t('auth.phonePlaceholder')}
          value={formData.phone}
          onChange={(value) => {
            setFormData({ ...formData, phone: value });
            if (fieldErrors.phone) setFieldErrors({ ...fieldErrors, phone: '' });
          }}
          name="phone"
          countryCode="+966"
          required
        />
        {fieldErrors.phone && (
          <p className="text-red-500 text-sm mt-1 font-ibm-plex">{fieldErrors.phone}</p>
        )}

        <AuthInput
          label={t('auth.password')}
          type="password"
          placeholder={t('auth.passwordPlaceholder')}
          value={formData.password}
          onChange={(value) => {
            setFormData({ ...formData, password: value });
            if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: '' });
          }}
          name="password"
          showTogglePassword
          required
        />
        {fieldErrors.password && (
          <p className="text-red-500 text-sm mt-1 font-ibm-plex">{fieldErrors.password}</p>
        )}

        <div className="flex justify-end pt-1">
          <Link href="/auth/forgot-password" className="font-beiruti font-normal text-primary text-md">
            {t('auth.forgotPassword')}
          </Link>
        </div>

        <div className="pt-6">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-primary text-white py-3 rounded-lg font-beiruti font-semibold text-[14px] h-[40px] hover:bg-primary/80 transition-colors whitespace-nowrap cursor-pointer disabled:bg-primary/40 disabled:cursor-not-allowed"
          >
            {isSubmitting ? t('auth.loginLoading') : t('auth.login')}
          </button>

          {errorMessage && (
            <p className="mt-3 text-center font-beiruti text-[16px] text-red-600">
              {errorMessage}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
