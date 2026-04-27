'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Portal from './Portal';

export interface FCMToastItem {
  id: string;
  title: string;
  body: string;
  orderId?: string;
}

interface NotificationToastProps {
  items: FCMToastItem[];
  onClose: (id: string) => void;
}

function ToastItem({ item, onClose }: { item: FCMToastItem; onClose: (id: string) => void }) {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => onClose(item.id), 6000);
    return () => clearTimeout(timer);
  }, [item.id, onClose]);

  const handleClick = () => {
    if (item.orderId) {
      router.push(`/dashboard/orders/${item.orderId}`);
    }
    onClose(item.id);
  };

  return (
    <div
      onClick={item.orderId ? handleClick : undefined}
      className={`
        flex items-start gap-3 bg-white border border-gray-100 shadow-lg rounded-xl px-4 py-3 w-[320px]
        animate-slide-in-right
        ${item.orderId ? 'cursor-pointer hover:shadow-xl hover:border-primary/30 transition-shadow' : ''}
      `}
    >
      {/* Bell icon */}
      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
        <i className="ri-notification-3-line text-lg text-primary"></i>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-[#0C1A26] leading-snug mb-0.5 truncate">
          {item.title}
        </p>
        <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">
          {item.body}
        </p>
        {item.orderId && (
          <p className="text-xs text-primary font-medium mt-1">
            اضغط لعرض الطلب
          </p>
        )}
      </div>

      {/* Close button */}
      <button
        onClick={(e) => { e.stopPropagation(); onClose(item.id); }}
        className="flex-shrink-0 w-6 h-6 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
      >
        <i className="ri-close-line text-base"></i>
      </button>
    </div>
  );
}

export default function NotificationToast({ items, onClose }: NotificationToastProps) {
  if (items.length === 0) return null;

  return (
    <Portal>
      <div className="fixed top-6 left-6 z-[300] flex flex-col gap-3">
        {items.map((item) => (
          <ToastItem key={item.id} item={item} onClose={onClose} />
        ))}
      </div>
    </Portal>
  );
}
