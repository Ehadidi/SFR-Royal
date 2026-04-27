'use client';

import { Suspense, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import AuthInput from '../components/AuthInput';
import { useLocale } from '../../contexts/LocaleContext';
import { ApiError } from '@/lib/api-client';
import { useApi } from '@/hooks/useApi';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';

function ResetPasswordContent() {
  const { t } = useLocale();
  const searchParams = useSearchParams();
  const phone = searchParams.get('phone')?.trim() || '';
  const { api } = useApi();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isDisabled = !password.trim() || !confirmPassword.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isDisabled) return;
    if (password !== confirmPassword) {
      setError(t('auth.errorPasswordMismatch'));
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = new FormData();
      payload.append('country_code', '966');
      payload.append('phone', phone.replace(/\D/g, ''));
      payload.append('password', password);

      await api.postPublic('/provider/reset-password', payload);
      setError('');
      window.location.href = '/auth';
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message || t('auth.loginRequestFailed'));
      } else {
        setError(t('auth.loginNetworkError'));
      }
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

        <h1 className="mb-4 font-beiruti text-[30px] font-bold leading-none text-[#0C1A26] md:text-3xl">
          {t('auth.resetPasswordTitle')}
        </h1>

        <p className="mx-auto max-w-[650px] font-beiruti text-[15px] font-normal leading-[1.55] text-[#4B5563] md:text-[20px]">
          {t('auth.resetPasswordSubtitle')}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto w-full max-w-[600px] space-y-8">
        <AuthInput
          label={t('auth.passwordRequired')}
          type="password"
          placeholder={t('auth.passwordPlaceholder')}
          value={password}
          onChange={setPassword}
          name="reset-password"
          showTogglePassword
          required
        />

        <AuthInput
          label={t('auth.confirmPasswordRequired')}
          type="password"
          placeholder={t('auth.confirmPasswordPlaceholder')}
          value={confirmPassword}
          onChange={setConfirmPassword}
          name="confirm-reset-password"
          showTogglePassword
          required
        />

        <div className="pt-4">
          <button
            type="submit"
            disabled={isSubmitting || isDisabled}
            className="h-[40px] w-full rounded-md bg-primary font-beiruti text-md font-semibold text-white shadow-[0_8px_20px_rgba(45,100,139,0.2)] transition-colors hover:bg-primary/80 disabled:cursor-not-allowed disabled:bg-primary/40 disabled:shadow-none"
          >
            {isSubmitting ? t('auth.savingLoading') : t('auth.saveNewPassword')}
          </button>
        </div>

        {error && (
          <p className="text-center font-beiruti text-[16px] text-red-600">{error}</p>
        )}

        <p className="pt-1 text-center font-beiruti text-md font-semibold text-primary">
          <Link href="/auth" className="">
            {t('auth.backToLogin')}
          </Link>
        </p>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] w-full items-center justify-center" aria-busy>
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
