'use client';

import { useEffect } from 'react';
import Portal from './Portal';

interface ErrorToastProps {
  message: string;
  onClose: () => void;
}

export default function ErrorToast({ message, onClose }: ErrorToastProps) {
  useEffect(() => {
    const t = setTimeout(onClose, 8000);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <Portal>
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-red-600 text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-3 z-[200] max-w-sm w-full">
        <i className="ri-error-warning-line text-xl flex-shrink-0"></i>
        <span className="text-sm flex-1">{message}</span>
        <button onClick={onClose} className="flex-shrink-0 hover:opacity-70 cursor-pointer">
          <i className="ri-close-line text-xl"></i>
        </button>
      </div>
    </Portal>
  );
}
