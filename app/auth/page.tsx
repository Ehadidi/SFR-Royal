'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { Loader2 } from 'lucide-react';
import LoginForm from './LoginForm';
import RegistrationForm from './RegistrationForm';
import SubmissionMessage from './SubmissionMessage';
import AuthTabs from './components/AuthTabs';
import { useLocale } from '../contexts/LocaleContext';

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] w-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
      <AuthPageContent />
    </Suspense>
  );
}

function AuthPageContent() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');

  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const { t } = useLocale();

  useEffect(() => {
    if (searchParams.get('tab') === 'register') {
      setActiveTab('register');
    }
  }, [searchParams]);

  const handleRegistrationSuccess = () => {
    setShowSuccessMessage(true);
  };

  return (
    <div className="w-full">
      {!showSuccessMessage ? (
        <>
          {/* Logo and Title */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-6">
              <Image
                src="/images/logo.png"
                alt="sfr"
                width={160}
                height={56}
                className="w-auto h-[80px] object-contain"
              />
            </div>
            <h1 className="font-beiruti font-bold text-[#0C1A26] text-4xl mb-3">
              {t('auth.title')}
            </h1>
            <p className="font-beiruti font-normal text-[#6B7280] text-xl">
              {t('auth.subtitle')}
            </p>
          </div>

          <AuthTabs activeTab={activeTab} onTabChange={setActiveTab} />

          <div className="mt-6">
            {activeTab === 'login' ? (
              <LoginForm />
            ) : (
              <RegistrationForm onSuccess={handleRegistrationSuccess} />
            )}
          </div>
        </>
      ) : (
        <SubmissionMessage />
      )}
    </div>
  );
}
