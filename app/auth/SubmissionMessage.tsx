'use client';

import { useLocale } from '../contexts/LocaleContext';

export default function SubmissionMessage() {
  const { t } = useLocale();

  return (
    <div className="py-12 text-center">
      <div className="mb-6 inline-flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
        <i className="ri-checkbox-circle-line flex h-12 w-12 items-center justify-center text-5xl text-green-600"></i>
      </div>

      <h2 className="mb-4 font-beiruti text-2xl font-bold text-[#0C1A26]">
        {t('auth.submissionSuccessTitle')}
      </h2>

      <p className="mx-auto max-w-md font-beiruti text-lg leading-relaxed text-gray-600">
        {t('auth.submissionSuccessDescription')}
      </p>

      <div className="mt-8">
        <a
          href="/"
          className="inline-block cursor-pointer whitespace-nowrap rounded-lg bg-primary px-8 py-3 font-beiruti font-semibold text-white transition-colors hover:bg-primary/80"
        >
          {t('auth.backToHome')}
        </a>
      </div>
    </div>
  );
}
