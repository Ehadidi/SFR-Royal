'use client';

import Image from 'next/image';
import { useLocale } from '../../contexts/LocaleContext';

export default function AuthSidebar() {
  const { t } = useLocale();

  return (
    <div className="hidden lg:flex lg:w-[40%] relative overflow-hidden">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0">
        <Image
          src="/images/auth-banner.png"
          alt="Books background"
          fill
          className="object-cover"
          priority
        />
        <div 
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(167.37deg, rgba(0, 0, 0, 0) 32.92%, rgba(45, 100, 139, 0.8) 92.78%)'
          }}
        />
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col justify-end h-full p-12 pb-24">
        <div className="space-y-4 text-right">
          <h1 className="font-beiruti font-bold text-white text-5xl leading-tight">
            {t('auth.sidebarTitle')}
          </h1>
          <p className="font-beiruti font-medium text-[#eae9e9] text-2xl leading-relaxed">
            {t('auth.sidebarSubtitle')}
          </p>
        </div>

        {/* Decorative Line */}
        <div className="absolute bottom-24 left-12 right-12">
          <div className="h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
        </div>
      </div>
    </div>
  );
}
