'use client'

import { Suspense, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale } from '../../contexts/LocaleContext';
import { useApi } from '@/hooks/useApi';
import { ApiError } from '@/lib/api-client';
import { useAuth } from '../../contexts/AuthContext';
import SuccessModal from '../components/SuccessModal';
import { getFCMToken } from '@/lib/firebase';
import { Loader2 } from 'lucide-react';

const OTP_LENGTH = 4;
const INITIAL_SECONDS = 60;

function VerifyOtpContent() {
  const { t } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawPhone = searchParams.get('phone')?.trim() || '';
  const [contact, setContact] = useState(() => (rawPhone ? `+966 ${rawPhone}` : ''));
  const { api } = useApi();

  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));
  const [secondsLeft, setSecondsLeft] = useState(INITIAL_SECONDS);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [timerKey, setTimerKey] = useState(0);
  const [error, setError] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successModalData, setSuccessModalData] = useState({
    title: '',
    message: '',
    buttonText: '',
    redirectPath: '',
  });
  const { login } = useAuth();
  const source = searchParams.get('source') || 'registration';

  useEffect(() => {
    setSecondsLeft(INITIAL_SECONDS);
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [timerKey]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const stored = sessionStorage.getItem('signup_result');
      if (stored) {
        const parsed = JSON.parse(stored);
        const phoneFromRes =
          parsed?.data?.phone ||
          parsed?.data?.user?.phone ||
          parsed?.phone ||
          '';
        if (phoneFromRes && !rawPhone) {
          setContact(`+966 ${phoneFromRes}`);
        } else if (phoneFromRes && rawPhone && phoneFromRes !== rawPhone) {
          setContact(`+966 ${phoneFromRes}`);
        }
      } else if (rawPhone) {
        setContact(`+966 ${rawPhone}`);
      }
    } catch {
      if (rawPhone) setContact(`+966 ${rawPhone}`);
    }
  }, [rawPhone]);

  const handleChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const nextOtp = [...otp];
    nextOtp[index] = digit;
    setOtp(nextOtp);

    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;

    const nextOtp = Array(OTP_LENGTH).fill('');
    pasted.split('').forEach((char, idx) => {
      nextOtp[idx] = char;
    });
    setOtp(nextOtp);

    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  const formatTime = (totalSeconds: number) => {
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
  };

  const otpCode = otp.join('');
  const canSubmit = otpCode.length === OTP_LENGTH;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError('');
    setIsSubmitting(true);

    try {
      // Get FCM token for device_id
      const fcmToken = await getFCMToken();
      const payload = new FormData();
      payload.append('code', otpCode);
      payload.append('country_code', '966');
      payload.append('phone', rawPhone);

      if (source === 'registration') {
        payload.append('device_id', fcmToken);
        payload.append('device_type', 'web');
        payload.append('_method', 'PATCH');

        const result = await api.postPublic<{
          key: string;
          msg?: string;
          data?: {
            token?: string;
            [key: string]: any;
          };
        }>('/provider/activate', payload);

        if (result.key === 'success' && result.data?.token) {
          login(result.data as any, result.data.token);
          setSuccessModalData({
            title: t('auth.accountCreatedSuccess'),
            message: t('auth.accountCreatedDescription'),
            buttonText: t('auth.goToDashboard'),
            redirectPath: '/dashboard',
          });
          setShowSuccessModal(true);
        } else if (result.key === 'needApprove') {
          setSuccessModalData({
            title: t('auth.accountCreatedSuccess'),
            message: t('auth.accountNeedsApproval'),
            buttonText: t('auth.goToLogin'),
            redirectPath: '/auth',
          });
          setShowSuccessModal(true);
        } else {
          setError(result.msg || t('auth.loginRequestFailed'));
        }
      } else {
        const result = await api.postPublic<{ key: string; msg?: string }>(
          '/provider/forget-password-check-code', payload
        );
        if (result.key === 'success') {
          router.push(`/auth/reset-password?phone=${encodeURIComponent(rawPhone)}`);
        } else {
          setError(result.msg || t('auth.loginRequestFailed'));
        }
      }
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

  const handleSuccessModalClose = () => {
    setShowSuccessModal(false);
    if (successModalData.redirectPath) {
      router.push(successModalData.redirectPath);
    }
  };

  const handleSuccessModalButtonClick = () => {
    setShowSuccessModal(false);
    if (successModalData.redirectPath) {
      router.push(successModalData.redirectPath);
    }
  };

  const handleResend = async () => {
    setError('');
    setIsResending(true);
    try {
      const payload = new FormData();
      payload.append('country_code', '966');
      payload.append('phone', rawPhone);
      await api.postPublic('/provider/resend-code', payload);
      setTimerKey((prev) => prev + 1);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message || t('auth.loginRequestFailed'));
      } else {
        setError(t('auth.loginNetworkError'));
      }
    } finally {
      setIsResending(false);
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

        <h1 className="mb-4 font-beiruti text-xl font-bold leading-none text-[#0C1A26] md:text-3xl">
          {t('auth.verifyOtpTitle')}
        </h1>

        <p className="mx-auto max-w-[650px] font-beiruti text-[14px] font-normal leading-[1.55] text-[#4B5563] md:text-[20px]">
          {t('auth.verifyOtpDescriptionStart')}{' '}
          <span className="font-semibold text-[#374151]" dir="ltr">
            {contact}
          </span>
          . {t('auth.verifyOtpDescriptionEnd')}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto w-full max-w-[600px]">
        <div className="mb-10 flex items-center justify-center gap-3 md:gap-5" dir="ltr">
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              className={`h-[50px] w-[50px] rounded-lg border-2 text-center font-ibm-plex text-xl font-semibold text-[#0C1A26] outline-none transition ${
                digit
                  ? 'border-primary bg-white'
                  : 'border-[#D7E2EC] bg-[#EAF0F5] focus:border-primary focus:bg-white'
              }`}
              aria-label={`${t('auth.otpDigit')} ${index + 1}`}
            />
          ))}
        </div>

        {secondsLeft > 0 ? (
          <p className="mb-12 text-center font-beiruti text-xl font-normal text-[#222B38]">
            {t('auth.otpExpiresIn')}{' '}
            <span className="font-semibold text-primary" dir="ltr">
              {formatTime(secondsLeft)}
            </span>
          </p>
        ) : (
          <div className="mb-12 flex justify-center">
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending}
              className="font-beiruti text-md font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isResending ? t('auth.resendingLoading') : t('auth.resendCode')}
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={!canSubmit || isSubmitting}
          className="h-[40px] w-full rounded-md bg-primary font-beiruti text-md font-semibold text-white shadow-[0_8px_20px_rgba(45,100,139,0.2)] transition-colors hover:bg-primary/80 disabled:cursor-not-allowed disabled:bg-primary/40 disabled:shadow-none"
        >
          {isSubmitting ? t('auth.verifyingLoading') : t('auth.verifyButton')}
        </button>

        {error && (
          <p className="mt-4 text-center font-beiruti text-[14px] text-red-600">{error}</p>
        )}

        <SuccessModal
          isOpen={showSuccessModal}
          onClose={handleSuccessModalClose}
          title={successModalData.title}
          message={successModalData.message}
          buttonText={successModalData.buttonText}
          onButtonClick={handleSuccessModalButtonClick}
        />

        <p className="mt-5 text-center font-beiruti text-md text-[#2A3342]">
          {t('auth.noAccount')}{' '}
          <Link href="/auth?tab=register" className="font-semibold text-primary">
            {t('auth.createNewAccount')}
          </Link>
        </p>
      </form>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] w-full items-center justify-center" aria-busy>
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />
        </div>
      }
    >
      <VerifyOtpContent />
    </Suspense>
  );
}
