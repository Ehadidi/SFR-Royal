'use client';

import { useLocale } from '../../contexts/LocaleContext';

interface AuthTabsProps {
  activeTab: 'login' | 'register';
  onTabChange: (tab: 'login' | 'register') => void;
}

export default function AuthTabs({ activeTab, onTabChange }: AuthTabsProps) {
  const { t } = useLocale();

  return (
    <div className="bg-secondary rounded-lg p-2 flex gap-3 h-[50px]">
      <button
        onClick={() => onTabChange('login')}
        className={`flex-1 py-1 px-6 rounded-md font-beiruti font-semibold text-[15px] transition-all duration-200 ${
          activeTab === 'login'
            ? 'bg-primary text-white shadow-md'
            : 'bg-transparent text-[#6B7280] hover:text-[#0C1A26]'
        }`}
      >
        {t('auth.login')}
      </button>
      <button
        onClick={() => onTabChange('register')}
        className={`flex-1 py-2 px-6 rounded-md font-beiruti font-semibold text-[15px] transition-all duration-200 ${
          activeTab === 'register'
            ? 'bg-primary text-white shadow-md'
            : 'bg-transparent text-[#6B7280] hover:text-[#0C1A26]'
        }`}
      >
        {t('auth.register')}
      </button>
    </div>
  );
}
