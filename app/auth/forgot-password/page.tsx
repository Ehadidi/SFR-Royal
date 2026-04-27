'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale } from '../../contexts/LocaleContext';
import { useApi } from '@/hooks/useApi';
import AuthInput from '../components/AuthInput';

export default function ForgotPasswordPage() {
  const { t } = useLocale();
  const router = useRouter();
  const { api } = useApi();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const canSubmit = phone.trim().length > 0 && !isSubmitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError('');
    setIsSubmitting(true);

    try {
      const fd = new FormData();
      fd.append('country_code', '966');
      fd.append('phone', phone.trim());

      const res = await api.postPublic<{ key: string; msg?: string }>(
        '/provider/forget-password-send-code', fd
      );

      if (res.key === 'success') {
        router.push(`/auth/verify-otp?phone=${encodeURIComponent(phone.trim())}&source=forgot-password`);
      } else {
        setError(res.msg || t('auth.loginRequestFailed'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.loginNetworkError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-10 text-center">
        <div className="mb-5 flex justify-center">
          <Image
            src="/images/logo.png"
            alt="sfr"
            width={160}
            height={56}
            className="h-[80px] w-auto object-contain"
          />
        </div>
        <h2 className="mb-2 font-beiruti text-[30px] font-bold leading-[1.1] text-[#0C1A26]">
          {t('auth.forgotPasswordTitle')}
        </h2>
        <p className="font-beiruti text-[18px] font-normal text-[#6B7280]">
          {t('auth.forgotPasswordSubtitle')}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto w-full max-w-[590px] space-y-5">
        <AuthInput
          label={t('auth.phone')}
          type="tel"
          placeholder={t('auth.phonePlaceholder')}
          value={phone}
          onChange={setPhone}
          name="forgot-phone"
          required
        />

        {error && (
          <p className="text-red-500 text-sm text-center">{error}</p>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="h-[40px] w-full cursor-pointer rounded-lg bg-primary font-beiruti text-[15px] font-semibold text-white transition-colors hover:bg-primary/80 disabled:cursor-not-allowed disabled:bg-primary/40"
        >
          {isSubmitting ? (
            <span className="flex items-center justify-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              {t('auth.sendVerificationCode')}
            </span>
          ) : (
            t('auth.sendVerificationCode')
          )}
        </button>

        <div className="pt-2 text-center">
          <Link href="/auth" className="font-beiruti text-[14px] font-medium text-primary">
            {t('auth.backToLogin')}
          </Link>
        </div>
      </form>
    </div>
  );
}
