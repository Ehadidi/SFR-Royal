'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useApi } from '@/hooks/useApi';
import { useLocale } from '../../contexts/LocaleContext';

interface TermsResponse {
  key: string;
  msg?: string;
  data?: {
    content?: string;
    description?: string;
    body?: string;
    text?: string;
    title?: string;
    [key: string]: unknown;
  };
}

export default function TermsPage() {
  const { t } = useLocale();
  const { api } = useApi();
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [fetchFailed, setFetchFailed] = useState(false);

  useEffect(() => {
    api
      .get<TermsResponse>('/terms', { noAuth: true })
      .then((result) => {
        const data = result?.data;
        setTitle(data?.title ?? '');
        setContent(
          data?.content ?? data?.description ?? data?.body ?? data?.text ?? ''
        );
      })
      .catch(() => setFetchFailed(true))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="w-full">
      <div className="mb-8 text-center">
        <div className="mb-5 flex justify-center">
          <Image
            src="/images/logo.png"
            alt="sfr"
            width={160}
            height={56}
            className="h-auto w-auto object-contain"
          />
        </div>
        <h1 className="font-beiruti text-[38px] font-bold leading-none text-[#0C1A26] md:text-4xl">
          {title || t('auth.termsAndConditions')}
        </h1>
      </div>

      <div className="mx-auto w-full max-w-[650px] font-beiruti text-[#0C1A26]" dir="rtl">
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : fetchFailed ? (
          <p className="text-center text-[16px] text-[#9CA3AF]">{t('auth.termsLoadError')}</p>
        ) : content ? (
          <div
            className="prose prose-sm max-w-none text-[16px] text-center leading-relaxed text-[#374151]
              [&_h1]:mb-2 [&_h1]:text-[22px] [&_h1]:font-bold [&_h1]:text-[#0C1A26]
              [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-[20px] [&_h2]:font-bold [&_h2]:text-[#0C1A26]
              [&_h3]:mb-1 [&_h3]:mt-3 [&_h3]:text-[18px] [&_h3]:font-semibold [&_h3]:text-[#0C1A26]
              [&_li]:my-1 [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pr-5"
            dangerouslySetInnerHTML={{ __html: content }}
          />
        ) : (
          <p className="text-center text-[16px] text-[#9CA3AF]">{t('auth.termsNoContent')}</p>
        )}

        <div className="mt-8 text-center">
          <Link
            href="/auth"
            className="font-beiruti text-[17px] font-semibold text-primary hover:underline"
          >
            {t('auth.backToLogin')}
          </Link>
        </div>
      </div>
    </div>
  );
}
