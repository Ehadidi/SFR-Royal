import { useEffect } from 'react';
import { onMessage, isSupported } from 'firebase/messaging';
import { messaging } from '@/lib/firebase';
import type { FCMToastItem } from '@/app/components/NotificationToast';

type OnNotification = (item: FCMToastItem) => void;

export function useFCMForeground(onNotification: OnNotification) {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let unsubscribe: (() => void) | null = null;

    const setup = async () => {
      try {
        const supported = await isSupported();
        if (!supported || !messaging) return;

        unsubscribe = onMessage(messaging, (payload) => {
          const title = payload.notification?.title ?? payload.data?.title ?? '';
          const body = payload.notification?.body ?? payload.data?.body ?? '';
          const orderId = payload.data?.order_id ?? undefined;

          if (!title && !body) return;

          const item: FCMToastItem = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            title,
            body,
            orderId,
          };

          onNotification(item);
        });
      } catch (err) {
        console.error('useFCMForeground setup error:', err);
      }
    };

    setup();
    return () => { unsubscribe?.(); };
  // onNotification is stable when wrapped in useCallback in the parent
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
