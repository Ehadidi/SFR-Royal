'use client';

import { useLocale } from '../../contexts/LocaleContext';
import Portal from '@/app/components/Portal';

interface SuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  buttonText: string;
  onButtonClick: () => void;
}

export default function SuccessModal({
  isOpen,
  onClose,
  title,
  message,
  buttonText,
  onButtonClick,
}: SuccessModalProps) {
  const { t } = useLocale();

  if (!isOpen) return null;

  return (
    <Portal>
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl">
        <div className="mb-6 flex justify-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
            <i className="ri-checkbox-circle-line flex h-12 w-12 items-center justify-center text-5xl text-green-600"></i>
          </div>
        </div>

        <h2 className="mb-4 font-beiruti text-2xl font-bold text-[#0C1A26]">
          {title}
        </h2>

        <p className="mx-auto mb-8 font-beiruti text-lg leading-relaxed text-gray-600">
          {message}
        </p>

        <div className="flex gap-4">
          <button
            onClick={onButtonClick}
            className="flex-1 cursor-pointer rounded-xl bg-primary px-6 py-3 font-beiruti font-semibold text-white transition-colors hover:bg-primary/80"
          >
            {buttonText}
          </button>
        </div>
      </div>
    </div>
    </Portal>
  );
}
