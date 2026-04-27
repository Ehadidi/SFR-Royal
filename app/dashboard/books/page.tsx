'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useApi } from '@/hooks/useApi';
import Portal from '@/app/components/Portal';
import { useLocale } from '@/app/contexts/LocaleContext';

interface Product {
  id: number;
  product_num: string;
  title: string;
  content: string;
  image: string;
  price: string;
  currency: string;
  is_available: boolean;
  avg_rate: number;
  status: { key: number | string; name: string; title: string; details_text: string };
  category_name: string;
  created_at: string;
}

interface Pagination {
  total_items: number;
  count_items: number;
  per_page: number;
  total_pages: number;
  current_page: number;
  next_page_url: string | null;
  perv_page_url: string | null;
}

interface ProductsResponse {
  key: string;
  msg: string;
  data: {
    products: Product[];
    pagination: Pagination;
  };
}

export default function BooksManagement() {
  const { api } = useApi();
  const { t } = useLocale();
  const [books, setBooks] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedBook, setSelectedBook] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get<ProductsResponse>(`/provider/products/index?page=${currentPage}`)
      .then((res) => {
        setBooks(res.data.products);
        setPagination(res.data.pagination);
      })
      .catch(() => setError(t('books.loadError')))
      .finally(() => setLoading(false));
  }, [currentPage]);

  const getAvailabilityBadge = (isAvailable: boolean) =>
    isAvailable
      ? 'bg-[#E8F4FF] text-primary border border-primary/20'
      : 'bg-[#FFF3E8] text-[#C25A00] border border-[#C25A00]/20';

  const getPublishStatusBadge = (status: { key: number | string; name: string; title: string; details_text: string }) => {
    const statusName = typeof status === 'object' && status !== null ? status.name : String(status);
    switch (statusName) {
      case 'approved': return { label: t('books.statusApproved'), cls: 'bg-green-100 text-green-700' };
      case 'pending': return { label: t('books.statusPending'), cls: 'bg-orange-100 text-orange-700' };
      case 'rejected': return { label: t('books.statusRejected'), cls: 'bg-red-100 text-red-700' };
      default: return { label: statusName, cls: 'bg-gray-100 text-gray-600' };
    }
  };

  const handleDelete = (bookId: number) => {
    setSelectedBook(bookId);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!selectedBook) return;
    setIsDeleting(true);
    try {
      await api.delete(`/provider/products/${selectedBook}`);
      setBooks(prev => prev.filter(b => b.id !== selectedBook));
      setShowDeleteModal(false);
      setShowDeleteSuccess(true);
    } catch {
    } finally {
      setIsDeleting(false);
      setSelectedBook(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <p className="text-red-500 text-lg">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 page-transition">
      <div className="flex items-center justify-between">
        <div className="text-right">
          <h1 className="text-3xl font-bold text-[#0C1A26]">{t('books.title')}</h1>
          <p className="text-gray-500 mt-1 text-sm">{t('books.subtitle')}</p>
        </div>
        <Link
          href="/dashboard/books/add"
          className="h-[40px] w-[200px] text-[14px] flex items-center justify-center gap-2 px-5 py-3 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap"
        >
          <i className="ri-add-line text-lg"></i>
          <span className="font-medium">{t('books.addNewBook')}</span>
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {books.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
              <i className="ri-book-2-line text-4xl text-gray-400"></i>
            </div>
            <h3 className="text-xl font-semibold text-[#0C1A26] mb-2">{t('books.emptyTitle')}</h3>
            <p className="text-gray-600 mb-6">{t('books.emptySubtitle')}</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-secondary border-b border-gray-100">
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-500">{t('books.coverImage')}</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-500">{t('books.bookTitle')}</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-500">{t('books.category')}</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-500">{t('books.contentType')}</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-500">{t('books.availability')}</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-500">{t('books.price')}</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-500">{t('books.rating')}</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-500">{t('books.action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {books.map((book) => {
                    return (
                      <tr key={book.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-4 py-2">
                          <div className="w-10 h-14 rounded overflow-hidden bg-gray-100 flex-shrink-0">
                            <Image
                              src={book.image}
                              alt={book.title}
                              width={40}
                              height={56}
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-2">
                          <span className="text-sm font-semibold text-[#0C1A26] whitespace-nowrap">{book.title}</span>
                        </td>
                        <td className="px-4 py-2">
                          <span className="text-sm text-gray-600">{book.category_name || '—'}</span>
                        </td>
                        <td className="px-4 py-2">
                          <span className="text-sm text-gray-600">{book.content}</span>
                        </td>
                        <td className="px-4 py-2">
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getAvailabilityBadge(book.is_available)}`}>
                            {book.is_available ? t('books.available') : t('books.unavailable')}
                          </span>
                        </td>
                        <td className="px-4 py-2">
                          <span className="text-sm font-semibold text-[#0C1A26] whitespace-nowrap">{book.price} {book.currency}</span>
                        </td>
                        <td className="px-4 py-2">
                          {book.avg_rate > 0 ? (
                            <div className="flex items-center gap-1">
                              <span className="text-sm font-semibold text-[#0C1A26]">{book.avg_rate}</span>
                              <div className="flex items-center gap-0.5">
                                {[...Array(5)].map((_, i) => (
                                  <i
                                    key={i}
                                    className={`${i < Math.floor(book.avg_rate) ? 'ri-star-fill' : i < book.avg_rate ? 'ri-star-half-fill' : 'ri-star-line'} text-yellow-400 text-sm`}
                                  ></i>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/dashboard/books/${book.id}`}
                              className="flex justify-center items-center w-[70px] gap-1 px-3 py-1 rounded-lg border border-primary/30 text-primary hover:bg-primary/5 transition-colors text-xs font-medium whitespace-nowrap cursor-pointer"
                            >
                              <i className="ri-eye-line text-sm"></i>
                              <span>{t('books.view')}</span>
                            </Link>
                            <Link
                              href={`/dashboard/books/edit/${book.id}`}
                              className="flex justify-center items-center w-[70px] gap-1 px-3 py-1 rounded-lg border border-emerald-300 text-emerald-600 hover:bg-emerald-50 transition-colors text-xs font-medium whitespace-nowrap cursor-pointer"
                            >
                              <i className="ri-edit-line text-sm"></i>
                              <span>{t('books.edit')}</span>
                            </Link>
                            <button
                              onClick={() => handleDelete(book.id)}
                              className="w-8 h-8 flex items-center justify-center rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                            >
                              <i className="ri-delete-bin-line text-sm"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pagination && pagination.total_pages > 1 && (() => {
              const { total_pages, current_page } = pagination;

              const getPages = (): (number | '...')[] => {
                if (total_pages <= 7) return Array.from({ length: total_pages }, (_, i) => i + 1);
                const rangeSet = new Set(
                  [1, total_pages, current_page - 2, current_page - 1, current_page, current_page + 1, current_page + 2]
                    .filter(p => p >= 1 && p <= total_pages)
                );
                const sorted = Array.from(rangeSet).sort((a, b) => a - b);
                const result: (number | '...')[] = [];
                sorted.forEach((p, i) => {
                  if (i > 0 && p - sorted[i - 1] > 1) result.push('...');
                  result.push(p);
                });
                return result;
              };

              const pages = getPages();
              const btnBase = 'w-9 h-9 flex items-center justify-center rounded-lg text-sm font-medium transition-colors cursor-pointer';

              return (
                <div className="flex items-center justify-center gap-1.5 px-6 py-4 border-t border-gray-100">
                  {/* First page */}
                  <button
                    disabled={current_page === 1}
                    onClick={() => setCurrentPage(1)}
                    className={`${btnBase} border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed`}
                  >
                    <i className="ri-skip-right-line text-base"></i>
                  </button>

                  {/* Page numbers */}
                  {pages.map((p, i) =>
                    p === '...' ? (
                      <span key={`ellipsis-${i}`} className="w-9 h-9 flex items-center justify-center text-gray-400 text-sm">...</span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => setCurrentPage(p)}
                        className={`${btnBase} ${
                          p === current_page
                            ? 'bg-[#0C1A26] text-white border border-[#0C1A26]'
                            : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}

                  {/* Last page */}
                  <button
                    disabled={current_page === total_pages}
                    onClick={() => setCurrentPage(total_pages)}
                    className={`${btnBase} border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed`}
                  >
                    <i className="ri-skip-left-line text-base"></i>
                  </button>
                </div>
              );
            })()}
          </>
        )}
      </div>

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
              onClick={() => setShowDeleteSuccess(false)}
              className="w-full px-4 py-3 bg-primary text-white rounded-xl hover:bg-primary/80 transition-colors cursor-pointer font-medium"
            >
              {t('bookDetails.backToBooks')}
            </button>
          </div>
        </div>
      )}
      </Portal>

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
    </div>
  );
}
