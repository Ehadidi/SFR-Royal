import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useLocale } from '@/app/contexts/LocaleContext';

const APP_NAME = 'SFR';

export function usePageTitle() {
  const pathname = usePathname();
  const { t } = useLocale();

  useEffect(() => {
    const getTitle = (): string => {
      if (pathname === '/dashboard') return t('sidebar.home');
      if (pathname === '/dashboard/books/add') return t('pageTitle.addBook');
      if (pathname.startsWith('/dashboard/books/edit/')) return t('pageTitle.editBook');
      if (pathname === '/dashboard/books') return t('sidebar.bookManagement');
      if (pathname.startsWith('/dashboard/orders/')) return t('pageTitle.orderDetails');
      if (pathname === '/dashboard/orders') return t('sidebar.orders');
      if (pathname === '/dashboard/wallet/all') return t('pageTitle.allSettlements');
      if (pathname.startsWith('/dashboard/wallet/')) return t('pageTitle.settlementDetails');
      if (pathname === '/dashboard/wallet') return t('sidebar.wallet');
      if (pathname === '/dashboard/reviews') return t('sidebar.reviews');
      if (pathname === '/dashboard/notifications-coupons/add-notification') return t('pageTitle.addNotification');
      if (pathname === '/dashboard/notifications-coupons/add-coupon') return t('pageTitle.addCoupon');
      if (pathname.startsWith('/dashboard/notifications-coupons/edit-coupon/')) return t('pageTitle.editCoupon');
      if (pathname === '/dashboard/notifications-coupons') return t('sidebar.notifications');
      if (pathname === '/dashboard/notifications') return t('pageTitle.notifications');
      if (pathname === '/dashboard/support') return t('sidebar.support');
      if (pathname === '/dashboard/profile') return t('pageTitle.profile');
      if (pathname === '/auth/forgot-password') return t('pageTitle.forgotPassword');
      if (pathname === '/auth/verify-otp') return t('pageTitle.verifyOtp');
      if (pathname === '/auth/reset-password') return t('pageTitle.resetPassword');
      if (pathname === '/auth') return t('pageTitle.login');
      return APP_NAME;
    };

    const title = getTitle();
    document.title = title ? `${title} | ${APP_NAME}` : APP_NAME;
  }, [pathname, t]);
}
