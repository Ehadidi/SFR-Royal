'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import Portal from '@/app/components/Portal';
import ErrorToast from '@/app/components/ErrorToast';
import { useLocale } from '@/app/contexts/LocaleContext';
import { useApi } from '@/hooks/useApi';

interface Category {
  id: number;
  name: string;
  key: string;
}

interface Subcategory {
  id: number;
  name: string;
  key?: string;
}

interface ContentType {
  id: number;
  name: string;
}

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
  content_id?: number;
  category_id: number;
  category_name: string;
  rate_avg: number;
  rate_count: number;
  variants: BookVariant;
  sub_categories?: Array<{ id: number; name: string }>;
}

interface EditBookClientProps {
  bookId: string;
}

export default function EditBookClient({ bookId }: EditBookClientProps) {
  const router = useRouter();
  const { t } = useLocale();
  const { api } = useApi();

  const [loadingBook, setLoadingBook] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    subcategories: [] as string[],
    contentType: '',
    price: '',
    availability: 'available',
  });

  const [existingImages, setExistingImages] = useState<BookImage[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<number[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [newImagePreviews, setNewImagePreviews] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [errorToast, setErrorToast] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategoryOptions, setSubcategoryOptions] = useState<Subcategory[]>([]);
  const [contentTypes, setContentTypes] = useState<ContentType[]>([]);
  const [selectedCategoryKey, setSelectedCategoryKey] = useState('');
  const [digitalFile, setDigitalFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchAll = async () => {
      setLoadingBook(true);
      try {
        const [catRes, ctRes, bookRes] = await Promise.all([
          api.get<{ key: string; data: Category[] }>('/main-categories?lang=ar'),
          api.get<{ key: string; data: ContentType[] }>('/contents'),
          api.get<{ key: string; data: BookData }>(`/provider/products/show/${bookId}`),
        ]);

        const cats = catRes.data;
        const cts = ctRes.data;
        const book = bookRes.data;

        setCategories(cats);
        setContentTypes(cts);

        const cat = cats.find(c => c.id === book.category_id);
        setSelectedCategoryKey(cat?.key ?? '');

        const ct = book.content_id
          ? cts.find(c => c.id === book.content_id)
          : cts.find(c => c.name === book.content);

        setFormData({
          title: book.title ?? '',
          description: book.description ?? '',
          category: String(book.category_id ?? ''),
          subcategories: book.sub_categories?.map(s => String(s.id)) ?? [],
          contentType: ct ? String(ct.id) : '',
          price: book.variants?.price ?? '',
          availability: book.is_available ? 'available' : 'unavailable',
        });

        setExistingImages(book.variants?.images ?? []);
      } catch {
        setLoadError(t('editBook.errorLoading'));
      } finally {
        setLoadingBook(false);
      }
    };

    fetchAll();
  }, [bookId]);

  useEffect(() => {
    if (!formData.category) { setSubcategoryOptions([]); return; }
    api.get<{ key: string; data: Subcategory[] }>(`/sub-category/${formData.category}`)
      .then(res => setSubcategoryOptions(res.data))
      .catch(() => setSubcategoryOptions([]));
  }, [formData.category]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'category') {
      const cat = categories.find(c => String(c.id) === value);
      setSelectedCategoryKey(cat?.key ?? '');
      setDigitalFile(null);
    }
    setFormData(prev => ({
      ...prev,
      [name]: value,
      ...(name === 'category' ? { subcategories: [] } : {}),
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleImageUpload = (files: FileList | null) => {
    if (!files) return;
    const remaining = 5 - existingImages.length + removedImageIds.length - newImages.length;
    const newFiles = Array.from(files).slice(0, remaining);
    const previews = newFiles.map(f => URL.createObjectURL(f));
    setNewImages(prev => [...prev, ...newFiles]);
    setNewImagePreviews(prev => [...prev, ...previews]);
    if (errors.images) setErrors(prev => ({ ...prev, images: '' }));
  };

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleImageUpload(e.dataTransfer.files);
  };

  const removeExistingImage = (id: number) => {
    setRemovedImageIds(prev => [...prev, id]);
    setExistingImages(prev => prev.filter(img => img.id !== id));
  };

  const removeNewImage = (index: number) => {
    setNewImages(prev => prev.filter((_, i) => i !== index));
    setNewImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const isDigitalCategory = selectedCategoryKey === 'digital_books';
  const selectedSubId = formData.subcategories[0] ?? '';
  const selectedSubObj = subcategoryOptions.find(s => String(s.id) === selectedSubId);
  const selectedSubName = selectedSubObj?.name ?? '';
  const isAudioBook = selectedSubName.includes('صوت');
  const isEBook = selectedSubName.includes('إلكترون') || selectedSubName.includes('الكترون');

  const addSubcategory = (id: string) => {
    if (!id) return;
    if (isDigitalCategory) {
      setFormData(prev => ({ ...prev, subcategories: [id] }));
      setDigitalFile(null);
    } else if (!formData.subcategories.includes(id)) {
      setFormData(prev => ({ ...prev, subcategories: [...prev.subcategories, id] }));
    }
    if (errors.subcategories) setErrors(prev => ({ ...prev, subcategories: '' }));
  };

  const removeSubcategory = (subcategory: string) => {
    setFormData(prev => ({ ...prev, subcategories: prev.subcategories.filter(s => s !== subcategory) }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.title.trim()) newErrors.title = t('addBook.errorTitleRequired');
    if (!formData.description.trim()) newErrors.description = t('addBook.errorDescriptionRequired');
    const totalImages = existingImages.length + newImages.length;
    if (totalImages === 0) newErrors.images = t('addBook.errorImagesRequired');
    if (!formData.category) newErrors.category = t('addBook.errorCategoryRequired');
    if (formData.subcategories.length === 0) newErrors.subcategories = t('addBook.errorSubcategoriesRequired');
    if (!formData.contentType) newErrors.contentType = t('addBook.errorContentTypeRequired');
    if (!formData.price || parseFloat(formData.price) <= 0) newErrors.price = t('addBook.errorPriceRequired');
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      setErrorToast(Object.values(newErrors)[0]);
    }
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      const body = new FormData();
      body.append('title', formData.title);
      body.append('description', formData.description);
      newImages.forEach(img => body.append('images[]', img));
      if (formData.category) body.append('category_id', formData.category);
      formData.subcategories.forEach(id => body.append('sub_categories[]', id));
      if (formData.contentType) body.append('content_id', formData.contentType);
      if (formData.price) body.append('price', formData.price);
      body.append('is_available', formData.availability === 'available' ? 'true' : 'false');
      removedImageIds.forEach(id => body.append('deleted_images[]', String(id)));
      if (digitalFile) body.append('file', digitalFile);

      const result = await api.post<{ key: string; msg?: string }>(`/provider/products/update/${bookId}`, body);
      if (result.key === 'success') setShowSuccessModal(true);
      else if (result.key === 'fail') setErrorToast(result.msg || 'حدث خطأ');
    } catch (err) {
      setErrorToast(err instanceof Error ? err.message : t('editBook.errorSubmit'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingBook) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <i className="ri-loader-4-line animate-spin text-4xl text-primary"></i>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ri-error-warning-line text-3xl text-gray-400"></i>
          </div>
          <p className="text-gray-500 text-lg">{loadError}</p>
          <Link href={`/dashboard/books/${bookId}`} className="inline-block mt-4 text-primary hover:text-primary/80 font-medium cursor-pointer whitespace-nowrap">
            {t('editBook.backToBook')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-3xl font-bold text-[#0C1A26]">{t('editBook.title')}</h1>
        <p className="text-gray-600 mt-1">{t('editBook.subtitle')}</p>
      </div>

      <div className="space-y-6">
        {/* Basic Info */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <h2 className="text-xl font-bold text-[#0C1A26] mb-4 flex items-center gap-2">
            {t('addBook.basicInfo')}
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#0C1A26] mb-2">
                {t('addBook.bookName')} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder={t('addBook.bookNamePlaceholder')}
                className={`w-full px-4 py-3 border ${errors.title ? 'border-red-500' : 'border-gray-200'} rounded-lg text-sm focus:outline-none focus:border-primary transition-colors`}
              />
              {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#0C1A26] mb-2">
                {t('addBook.description')} <span className="text-red-500">*</span>
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder={t('addBook.descriptionPlaceholder')}
                rows={5}
                className={`w-full px-4 py-3 border ${errors.description ? 'border-red-500' : 'border-gray-200'} rounded-lg text-sm focus:outline-none focus:border-primary transition-colors resize-none`}
              />
              {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
            </div>
          </div>
        </div>

        {/* Images */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <h2 className="text-xl font-bold text-[#0C1A26] mb-4 flex items-center gap-2">
            {t('addBook.images')}
          </h2>

          {/* Existing images */}
          {existingImages.length > 0 && (
            <div className="mb-4">
              <p className="text-sm font-medium text-[#0C1A26] mb-3">{t('editBook.existingImages')}</p>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {existingImages.map(img => (
                  <div key={img.id} className="relative group">
                    <div className="relative h-40 bg-gray-100 rounded-lg overflow-hidden">
                      <Image src={img.image} alt="book" fill className="object-cover object-top" />
                    </div>
                    <button
                      onClick={() => removeExistingImage(img.id)}
                      className="absolute top-2 left-2 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <i className="ri-close-line"></i>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* New images upload */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed ${isDragging ? 'border-primary bg-blue-50' : errors.images ? 'border-red-500' : 'border-gray-300'} rounded-lg p-8 text-center transition-colors`}
          >
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
              <i className="ri-upload-cloud-line text-3xl text-gray-400"></i>
            </div>
            <p className="text-gray-600 mb-2">{t('addBook.dragImages')}</p>
            <label className="inline-block px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap">
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={e => handleImageUpload(e.target.files)}
                className="hidden"
              />
              {t('addBook.chooseImages')}
            </label>
            <p className="text-xs text-gray-500 mt-2">{t('addBook.imagesHint')}</p>
          </div>

          {errors.images && <p className="text-red-500 text-xs mt-2">{errors.images}</p>}

          {newImagePreviews.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mt-4">
              {newImagePreviews.map((preview, index) => (
                <div key={index} className="relative group">
                  <div className="relative h-40 bg-gray-100 rounded-lg overflow-hidden">
                    <Image src={preview} alt={`${t('addBook.imageAlt')} ${index + 1}`} fill className="object-cover object-top" />
                  </div>
                  <button
                    onClick={() => removeNewImage(index)}
                    className="absolute top-2 left-2 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <i className="ri-close-line"></i>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Classification */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <h2 className="text-2xl font-bold text-[#0C1A26] mb-1">{t('addBook.classification')}</h2>
          <p className="text-sm font-semibold text-[#0C1A26] mb-3">
            {t('addBook.mainCategory')} <span className="text-red-500">*</span>
          </p>

          <div className="relative mb-4">
            <i className="ri-folder-line absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-base pointer-events-none"></i>
            <select
              name="category"
              value={formData.category}
              onChange={handleInputChange}
              className={`w-full pr-9 pl-4 py-3 border ${errors.category ? 'border-red-500' : 'border-gray-200'} rounded-lg text-sm focus:outline-none focus:border-primary transition-colors appearance-none cursor-pointer bg-white text-gray-700`}
            >
              <option value="" disabled>{t('addBook.selectCategory')}</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            <i className="ri-arrow-down-s-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-base pointer-events-none"></i>
          </div>
          {errors.category && <p className="text-red-500 text-xs mb-3">{errors.category}</p>}

          <div>
            <p className="text-sm font-semibold text-[#0C1A26] mb-3">
              {t('addBook.subcategories')} <span className="text-red-500">*</span>
            </p>
            <div className="relative">
              <i className="ri-folder-2-line absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-base pointer-events-none"></i>
              <select
                disabled={!formData.category || subcategoryOptions.length === 0}
                onChange={e => { if (e.target.value) addSubcategory(e.target.value); if (!isDigitalCategory) e.target.value = ''; }}
                value={isDigitalCategory ? (formData.subcategories[0] ?? '') : ''}
                className={`w-full pr-9 pl-4 py-3 border ${errors.subcategories ? 'border-red-500' : 'border-gray-200'} rounded-lg text-sm focus:outline-none focus:border-primary transition-colors appearance-none cursor-pointer bg-white text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <option value="" disabled>
                  {!formData.category ? t('addBook.selectCategory') : subcategoryOptions.length === 0 ? t('addBook.noSubcategories') : t('addBook.selectSubcategory')}
                </option>
                {subcategoryOptions
                  .filter(sub => isDigitalCategory || !formData.subcategories.includes(String(sub.id)))
                  .map(sub => (
                    <option key={sub.id} value={String(sub.id)}>{sub.name}</option>
                  ))}
              </select>
              <i className="ri-arrow-down-s-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-base pointer-events-none"></i>
            </div>
            {errors.subcategories && <p className="text-red-500 text-xs mt-2">{errors.subcategories}</p>}

            {!isDigitalCategory && formData.subcategories.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {formData.subcategories.map(id => {
                  const name = subcategoryOptions.find(s => String(s.id) === id)?.name ?? id;
                  return (
                    <div key={id} className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-primary rounded-lg text-sm">
                      <span>{name}</span>
                      <button type="button" onClick={() => removeSubcategory(id)} className="w-4 h-4 flex items-center justify-center hover:text-red-600 transition-colors cursor-pointer">
                        <i className="ri-close-line"></i>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {isDigitalCategory && selectedSubName && (
              <div className="mt-4">
                <p className="text-sm font-semibold text-[#0C1A26] mb-3">
                  {isAudioBook ? t('addBook.uploadAudioFile') : isEBook ? t('addBook.uploadPdfFile') : t('addBook.uploadFile')}
                </p>
                <label className={`flex flex-col items-center justify-center w-full border-2 border-dashed rounded-xl p-8 cursor-pointer transition-colors ${digitalFile ? 'border-primary bg-secondary' : 'border-gray-200 hover:border-primary bg-white'}`}>
                  <input
                    type="file"
                    className="hidden"
                    accept={isAudioBook ? 'audio/*' : '.pdf'}
                    onChange={e => { if (e.target.files?.[0]) setDigitalFile(e.target.files[0]); }}
                  />
                  {digitalFile ? (
                    <div className="flex flex-col items-center gap-2 text-primary">
                      <i className={`text-4xl ${isAudioBook ? 'ri-headphone-line' : 'ri-file-pdf-line'}`}></i>
                      <span className="text-sm font-medium">{digitalFile.name}</span>
                      <button type="button" onClick={e => { e.preventDefault(); setDigitalFile(null); }} className="text-xs text-red-500 hover:text-red-700 mt-1 cursor-pointer">
                        {t('addBook.removeFile')}
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3 text-gray-400">
                      <i className="ri-upload-cloud-2-line text-4xl"></i>
                      <span className="text-sm">{t('addBook.dragFileHere')}</span>
                      <span className="px-5 py-2 bg-primary text-white text-sm rounded-lg hover:bg-primary/80 transition-colors">
                        {t('addBook.chooseFile')}
                      </span>
                    </div>
                  )}
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Content Type */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <h2 className="text-2xl font-bold text-[#0C1A26] mb-1">{t('addBook.contentType')}</h2>
          <p className="text-sm font-semibold text-[#0C1A26] mb-3">
            {t('addBook.contentType')} <span className="text-red-500">*</span>
          </p>
          <div className="relative">
            <i className="ri-layout-grid-line absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-base pointer-events-none"></i>
            <select
              value={formData.contentType}
              onChange={e => {
                setFormData(prev => ({ ...prev, contentType: e.target.value }));
                if (errors.contentType) setErrors(prev => ({ ...prev, contentType: '' }));
              }}
              className={`w-full pr-9 pl-4 py-3 border ${errors.contentType ? 'border-red-500' : 'border-gray-200'} rounded-lg text-sm focus:outline-none focus:border-primary transition-colors appearance-none cursor-pointer bg-white text-gray-700`}
            >
              <option value="" disabled>{t('addBook.selectContentType')}</option>
              {contentTypes.map(ct => (
                <option key={ct.id} value={ct.id}>{ct.name}</option>
              ))}
            </select>
            <i className="ri-arrow-down-s-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-base pointer-events-none"></i>
          </div>
          {errors.contentType && <p className="text-red-500 text-xs mt-2">{errors.contentType}</p>}
        </div>

        {/* Price & Availability */}
        <div className="grid grid-cols-1 gap-6">
          <div className="bg-white rounded-xl border border-gray-100 p-6">
            <h2 className="text-2xl font-bold text-[#0C1A26] mb-1">{t('addBook.price')}</h2>
            <p className="text-sm font-semibold text-[#0C1A26] mb-3">
              {t('addBook.priceLabel')} <span className="text-red-500">*</span>
            </p>
            <div className="relative">
              <Image src="/images/price.png" alt="price" width={16} height={16} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleInputChange}
                placeholder={t('addBook.pricePlaceholder')}
                min="0"
                step="0.01"
                className={`w-full pr-9 pl-14 py-3 border ${errors.price ? 'border-red-500' : 'border-gray-200'} rounded-lg text-sm focus:outline-none focus:border-primary transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
              />
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none">{t('addBook.currency')}</span>
            </div>
            {errors.price && <p className="text-red-500 text-xs mt-1">{errors.price}</p>}
          </div>

          <div className="bg-white rounded-xl border border-gray-100 p-6">
            <h2 className="text-2xl font-bold text-[#0C1A26] mb-1">{t('addBook.availability')}</h2>
            <p className="text-md font-bold mb-4">{t('addBook.selectAvailability')}</p>
            <div className="flex gap-3">
              {[
                { value: 'available', label: t('addBook.available') },
                { value: 'unavailable', label: t('addBook.unavailable') },
              ].map(opt => {
                const selected = formData.availability === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, availability: opt.value }))}
                    className={`flex items-center justify-between w-[150px] gap-2 px-5 py-2.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      selected ? 'bg-[#B2D0E6] border-primary text-[#0C1A26]' : 'bg-secondary border-gray-200 text-gray-500 hover:border-primary'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${selected ? 'border-primary' : 'border-gray-300'}`}>
                      {selected && <span className="w-2 h-2 rounded-full bg-primary" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-3 justify-end">
        <Link
          href={`/dashboard/books/${bookId}`}
          className="h-[40px] px-5 flex items-center justify-center gap-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap text-sm"
        >
          {t('editBook.backToBook')}
        </Link>
        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="h-[40px] w-[200px] text-[14px] flex items-center justify-center gap-2 px-5 py-3 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <><i className="ri-loader-4-line animate-spin"></i> {t('editBook.saving')}</>
          ) : (
            t('editBook.saveChanges')
          )}
        </button>
      </div>

      <Portal>
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
              <i className="ri-check-line text-3xl text-green-600"></i>
            </div>
            <h3 className="text-xl font-bold text-[#0C1A26] text-center mb-2">{t('editBook.savedSuccess')}</h3>
            <p className="text-gray-600 text-center mb-6">{t('editBook.savedMsg')}</p>
            <button
              onClick={() => { setShowSuccessModal(false); router.push(`/dashboard/books/${bookId}`); }}
              className="w-full px-4 py-3 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t('editBook.backToBook')}
            </button>
          </div>
        </div>
      )}
      </Portal>

      {errorToast && <ErrorToast message={errorToast} onClose={() => setErrorToast('')} />}
    </div>
  );
}
