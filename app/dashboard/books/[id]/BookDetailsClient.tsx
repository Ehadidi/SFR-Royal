'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import Portal from '@/app/components/Portal';
import ErrorToast from '@/app/components/ErrorToast';
import { useLocale } from '@/app/contexts/LocaleContext';
import { useApi } from '@/hooks/useApi';

interface BookImage {
  id: number;
  image: string;
}

interface BookVariant {
  id: number;
  price: string;
  discount_price: string;
  images: BookImage[];
}

interface BookData {
  id: number;
  type: string;
  is_available: boolean;
  title: string;
  description: string;
  content: string;
  category_id: number;
  category_name: string;
  rate_avg: number;
  rate_count: number;
  variants: BookVariant;
}

interface BookDetailsClientProps {
  bookId: string;
}

export default function BookDetailsClient({ bookId }: BookDetailsClientProps) {
  const router = useRouter();
  const { t } = useLocale();
  const { api } = useApi();
  const [book, setBook] = useState<BookData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);
  const [errorToast, setErrorToast] = useState('');

  const confirmDelete = async () => {
    setIsDeleting(true);
    try {
      const result = await api.delete<{ key: string; msg?: string }>(`/provider/products/${bookId}`);
      setShowDeleteModal(false);
      if (result.key === 'success') setShowDeleteSuccess(true);
      else if (result.key === 'fail') setErrorToast(result.msg || 'حدث خطأ');
    } catch {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    api.get<{ key: string; data: BookData }>(`/provider/products/show/${bookId}`)
      .then((res) => setBook(res.data))
      .catch(() => setError(t('bookDetails.errorLoading')))
      .finally(() => setLoading(false));
  }, [bookId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <i className="ri-loader-4-line animate-spin text-4xl text-primary"></i>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ri-error-warning-line text-3xl text-gray-400"></i>
          </div>
          <p className="text-gray-500 text-lg">{error || t('bookDetails.notFound')}</p>
          <Link href="/dashboard/books" className="inline-block mt-4 text-primary hover:text-primary/80 font-medium cursor-pointer whitespace-nowrap">
            {t('bookDetails.backToBooks')}
          </Link>
        </div>
      </div>
    );
  }

  const coverImage = book.variants?.images?.[0]?.image;
  const price = book.variants?.price;

  return (
    <div className="space-y-6 page-transition">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#0C1A26]">{t('bookDetails.title')}</h1>
          <p className="text-gray-600 mt-1">{t('bookDetails.subtitle')}</p>
        </div>
        <div className="flex gap-3">
          <Link
            href={`/dashboard/books/edit/${book.id}`}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap text-sm font-medium"
          >
            <i className="ri-edit-line"></i>
            {t('bookDetails.editBook')}
          </Link>
          <button
            onClick={() => setShowDeleteModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap text-sm font-medium"
          >
            <i className="ri-delete-bin-line"></i>
            {t('bookDetails.deleteBook')}
          </button>
        </div>
      </div>

      {/* Availability badge */}
      <div>
        <span className={`px-4 py-1.5 rounded-full text-sm font-medium ${book.is_available ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {book.is_available ? t('bookDetails.available') : t('bookDetails.unavailable')}
        </span>
      </div>

      {/* Book card — image + title + rating */}
      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <div className="flex items-start gap-6">
          {coverImage && (
            <div className="relative w-36 h-48 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden">
              <Image src={coverImage} alt={book.title} fill className="object-cover object-top" />
            </div>
          )}
          <div className="flex-1 pt-1">
            <h2 className="text-2xl font-bold text-[#0C1A26] mb-4">{book.title}</h2>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <i key={i} className={`${i < Math.floor(book.rate_avg) ? 'ri-star-fill' : 'ri-star-line'} text-yellow-400 text-lg`}></i>
                ))}
              </div>
              {book.rate_avg > 0 && <span className="text-base font-medium text-[#0C1A26]">{book.rate_avg}</span>}
              <span className="text-sm text-gray-500">({book.rate_count} {t('bookDetails.ratingCount')})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Book data section */}
      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <h3 className="text-xl font-bold text-[#0C1A26] mb-5 flex items-center gap-2">
          <i className="ri-user-3-line text-primary text-xl"></i>
          {t('bookDetails.bookData')}
        </h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-gray-100">
            <span className="text-gray-500 text-sm">{t('bookDetails.category')}</span>
            <span className="text-[#0C1A26] font-medium text-sm">{book.category_name}</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-gray-100">
            <span className="text-gray-500 text-sm">{t('bookDetails.contentType')}</span>
            <span className="text-[#0C1A26] font-medium text-sm">{book.content}</span>
          </div>
          {price && (
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500 text-sm">{t('bookDetails.price')}</span>
              <span className="text-[#0C1A26] font-medium text-sm">{price} {t('bookDetails.currency')}</span>
            </div>
          )}
        </div>
      </div>

      {/* Description section */}
      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <h3 className="text-xl font-bold text-[#0C1A26] mb-4 flex items-center gap-2">
          <i className="ri-file-text-line text-primary text-xl"></i>
          {t('bookDetails.descriptionTitle')}
        </h3>
        <p className="text-gray-700 leading-relaxed">{book.description}</p>
      </div>

      {/* Delete success modal */}
      <Portal>
      {showDeleteSuccess && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-8 shadow-xl text-center">
            <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-primary flex items-center justify-center">
              <i className="ri-check-line text-4xl text-white"></i>
            </div>
            <h3 className="text-xl font-bold text-[#0C1A26] mb-2">{t('books.deleteSuccess')}</h3>
            <p className="text-gray-500 text-sm mb-6">{t('books.deleteSuccessMsg')}</p>
            <button
              onClick={() => router.push('/dashboard/books')}
              className="w-full px-4 py-3 bg-primary text-white rounded-xl hover:bg-primary/80 transition-colors cursor-pointer font-medium"
            >
              {t('bookDetails.backToBooks')}
            </button>
          </div>
        </div>
      )}
      </Portal>

      {/* Delete confirmation modal */}
      <Portal>
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl">
            <div className="flex items-center justify-center gap-2 mb-3">
              <i className="ri-error-warning-line text-2xl text-red-500"></i>
              <h3 className="text-xl font-bold text-red-500">{t('books.deleteConfirmTitle')}</h3>
            </div>
            <p className="text-gray-700 text-center mb-6">{t('books.deleteConfirmMessage')}</p>
            <div className="flex gap-3">
              <button
                onClick={confirmDelete}
                disabled={isDeleting}
                className="flex-1 px-4 py-2.5 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors cursor-pointer font-medium disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isDeleting && <i className="ri-loader-4-line animate-spin"></i>}
                {t('books.deleteConfirmTitle')}
              </button>
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2.5 bg-[#D5E6F4] text-gray-600 rounded-xl hover:bg-gray-200 transition-colors cursor-pointer font-medium"
              >
                {t('books.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
      </Portal>

      {errorToast && <ErrorToast message={errorToast} onClose={() => setErrorToast('')} />}
    </div>
  );
}