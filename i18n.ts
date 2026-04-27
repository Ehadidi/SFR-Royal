import { notFound } from 'next/navigation';
import { getRequestConfig } from 'next-intl/server';

export const locales = ['ar', 'en'] as const;
export const defaultLocale = 'ar' as const;

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = (await requestLocale) || defaultLocale;

  if (!locales.includes(locale as any)) notFound();

  return {
    locale,
    messages: (await import(`./locales/${locale}.json`)).default
  };
});
