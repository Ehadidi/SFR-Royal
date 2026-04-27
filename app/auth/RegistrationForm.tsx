'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthInput from './components/AuthInput';
import { useLocale } from '../contexts/LocaleContext';
import { useApi } from '@/hooks/useApi';
import { ApiError } from '@/lib/api-client';
import { getFCMToken } from '@/lib/firebase';

interface RegistrationFormProps {
  onSuccess: () => void;
}

export default function RegistrationForm({ onSuccess }: RegistrationFormProps) {
  const { t } = useLocale();
  const { api } = useApi();
  const router = useRouter();
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    password: '',
    confirmPassword: '',
    bio: '',
    identity: null as File | null,
    commercial: null as File | null,
    logo: null as File | null,
    agreeToTerms: false
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = t('auth.errorFullNameRequired');
    } else if (formData.fullName.trim().length < 2) {
      newErrors.fullName = t('auth.errorFullNameMinLength');
    }

    const phoneDigits = formData.phone.replace(/\D/g, '');
    if (!phoneDigits) {
      newErrors.phone = t('auth.errorPhoneRequired');
    } else if (phoneDigits.length < 9 || phoneDigits.length > 10) {
      newErrors.phone = t('auth.errorPhoneInvalid');
    }

    if (!formData.password.trim()) {
      newErrors.password = t('auth.errorPasswordRequired');
    } else if (formData.password.length < 6) {
      newErrors.password = t('auth.errorPasswordMinLength');
    }

    if (!formData.confirmPassword.trim()) {
      newErrors.confirmPassword = t('auth.errorConfirmPasswordRequired');
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = t('auth.errorPasswordMismatch');
    }

    if (!formData.agreeToTerms) {
      newErrors.agreeToTerms = t('auth.errorTermsRequired');
    }

    if (!formData.identity) {
      newErrors.identity = t('auth.errorIdentityRequired');
    }

    if (!formData.commercial) {
      newErrors.commercial = t('auth.errorCommercialRequired');
    }

    if (!formData.bio.trim()) {
      newErrors.bio = t('auth.errorBioRequired');
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setIsSubmitting(true);

      // Get FCM token for device_id
      const fcmToken = await getFCMToken();

      const payload = new FormData();
      payload.append('name', formData.fullName);
      payload.append('phone', phoneDigits);
      payload.append('country_code', '966');
      payload.append('password', formData.password);
      payload.append('bio', formData.bio);
      payload.append('device_id', fcmToken);
      payload.append('device_type', 'web');
      payload.append('lang', 'ar');
      payload.append('mac_address', '');
      if (formData.identity) payload.append('identity_file', formData.identity);
      if (formData.commercial) payload.append('commercial_file', formData.commercial);
      if (formData.logo) payload.append('store_image', formData.logo);

      const result = await api.postPublic<{
        key: string;
        msg?: string;
        data?: any;
      }>('/provider/sign-up', payload);

      if (result.key === 'needActive') {
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('signup_result', JSON.stringify(result));
        }

        if (onSuccess) onSuccess();
        router.push(`/auth/verify-otp?phone=${encodeURIComponent(phoneDigits)}&source=registration`);
      } else {
        setSubmitError(result.msg || t('auth.loginRequestFailed'));
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message || t('auth.loginRequestFailed'));
      } else {
        setSubmitError(t('auth.loginNetworkError'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'identity' | 'commercial' | 'logo'
  ) => {
    const file = e.target.files?.[0] || null;
    setFormData({ ...formData, [field]: file });
    if (errors[field]) {
      setErrors({ ...errors, [field]: '' });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg">
      <div className="space-y-2">
        <AuthInput
          label={t('auth.fullName')}
          type="text"
          placeholder={t('auth.fullNamePlaceholder')}
          value={formData.fullName}
          onChange={(value) => {
            setFormData({ ...formData, fullName: value });
            if (errors.fullName) setErrors({ ...errors, fullName: '' });
          }}
          name="fullName"
          iconClassName="ri-user-line"
          required
        />
        {errors.fullName && (
          <p className="text-red-500 text-sm mt-1 font-ibm-plex">{errors.fullName}</p>
        )}

        <AuthInput
          label={t('auth.phone')}
          type="tel"
          placeholder={t('auth.phonePlaceholder')}
          value={formData.phone}
          onChange={(value) => {
            setFormData({ ...formData, phone: value });
            if (errors.phone) setErrors({ ...errors, phone: '' });
          }}
          name="phone-register"
          countryCode="+966"
          required
        />
        {errors.phone && (
          <p className="text-red-500 text-sm mt-1 font-ibm-plex">{errors.phone}</p>
        )}

        <AuthInput
          label={t('auth.password')}
          type="password"
          placeholder={t('auth.passwordPlaceholder')}
          value={formData.password}
          onChange={(value) => {
            setFormData({ ...formData, password: value });
            if (errors.password) setErrors({ ...errors, password: '' });
          }}
          name="password-register"
          showTogglePassword
          required
        />
        {errors.password && (
          <p className="text-red-500 text-sm mt-1 font-ibm-plex">{errors.password}</p>
        )}

        <div>
          <AuthInput
            label={t('auth.confirmPassword')}
            type="password"
            placeholder={t('auth.confirmPasswordPlaceholder')}
            value={formData.confirmPassword}
            onChange={(value) => {
              setFormData({ ...formData, confirmPassword: value });
              if (errors.confirmPassword) {
                setErrors({ ...errors, confirmPassword: '' });
              }
            }}
            name="confirmPassword"
            showTogglePassword
            required
          />
          {errors.confirmPassword && (
            <p className="text-red-500 text-sm mt-1 font-ibm-plex">{errors.confirmPassword}</p>
          )}
        </div>

        <div>
          <label htmlFor="bio" className="block font-beiruti font-semibold text-[#0C1A26] text-[14px] mb-2">
            {t('auth.bio')}
          </label>
          <textarea
            id="bio"
            value={formData.bio}
            onChange={(e) => {
              if (e.target.value.length <= 500) {
                setFormData({ ...formData, bio: e.target.value });
                if (errors.bio) setErrors({ ...errors, bio: '' });
              }
            }}
            className="w-full h-[100px] px-4 py-3 border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-[#0C1A26] resize-none font-beiruti font-medium text-[14px] placeholder:text-[#868C96] bg-white"
            placeholder={t('auth.bioPlaceholder')}
            rows={4}
            maxLength={500}
            // required
          />
          <p className="text-sm text-gray-500 mt-1 text-left text-[10px] font-ibm-plex">
            {formData.bio.length}/500
          </p>
          {errors.bio && (
            <p className="text-red-500 text-sm mt-1 font-ibm-plex">{errors.bio}</p>
          )}
        </div>

        <div>
          <label className="block font-beiruti font-semibold text-[#0C1A26] text-[16px] mb-2">
            {t('auth.documents')}
          </label>
          
          <div className="space-y-4">
            <div>
              <label htmlFor="identity" className="block font-ibm-plex font-medium text-gray-600 text-[14px] mb-2">
                {t('auth.identityDocument')} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="file"
                  id="identity"
                  onChange={(e) => handleFileChange(e, 'identity')}
                  className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png"
                />
                <label
                  htmlFor="identity"
                  className="flex items-center justify-center w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary transition-colors cursor-pointer bg-white"
                >
                  <div className="text-center">
                    <i className="ri-upload-cloud-line text-3xl text-gray-400 mb-2 w-8 h-8 flex items-center justify-center mx-auto"></i>
                    <p className="text-sm text-gray-600 font-ibm-plex">
                      {formData.identity ? formData.identity.name : t('auth.uploadFile')}
                    </p>
                  </div>
                </label>
              </div>
              {errors.identity && (
                <p className="text-red-500 text-sm mt-1 font-ibm-plex">{errors.identity}</p>
              )}
            </div>

            <div>
              <label htmlFor="commercial" className="block font-ibm-plex font-medium text-gray-600 text-[14px] mb-2">
                {t('auth.commercialDocument')} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="file"
                  id="commercial"
                  onChange={(e) => handleFileChange(e, 'commercial')}
                  className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png"
                />
                <label
                  htmlFor="commercial"
                  className="flex items-center justify-center w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary transition-colors cursor-pointer bg-white"
                >
                  <div className="text-center">
                    <i className="ri-upload-cloud-line text-3xl text-gray-400 mb-2 w-8 h-8 flex items-center justify-center mx-auto"></i>
                    <p className="text-sm text-gray-600 font-ibm-plex">
                      {formData.commercial ? formData.commercial.name : t('auth.uploadFile')}
                    </p>
                  </div>
                </label>
              </div>
              {errors.commercial && (
                <p className="text-red-500 text-sm mt-1 font-ibm-plex">{errors.commercial}</p>
              )}
            </div>

            <div>
              <label htmlFor="logo" className="block font-ibm-plex font-medium text-gray-600 text-[14px] mb-2">
                {t('auth.logoOptional')}
              </label>
              <div className="relative">
                <input
                  type="file"
                  id="logo"
                  onChange={(e) => handleFileChange(e, 'logo')}
                  className="hidden"
                  accept=".jpg,.jpeg,.png,.svg"
                />
                <label
                  htmlFor="logo"
                  className="flex items-center justify-center w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary transition-colors cursor-pointer bg-white"
                >
                  <div className="text-center">
                    <i className="ri-image-add-line text-3xl text-gray-400 mb-2 w-8 h-8 flex items-center justify-center mx-auto"></i>
                    <p className="text-sm text-gray-600 font-ibm-plex">
                      {formData.logo ? formData.logo.name : t('auth.uploadLogo')}
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.agreeToTerms}
              onChange={(e) => {
                setFormData({ ...formData, agreeToTerms: e.target.checked });
                if (errors.agreeToTerms) {
                  setErrors({ ...errors, agreeToTerms: '' });
                }
              }}
              className="w-5 h-5 text-primary border-gray-300 rounded focus:ring-primary cursor-pointer"
            />
            <span className="text-sm text-[#0C1A26] font-ibm-plex">
              {t('auth.agreeToTerms')} <a href="/auth/terms" target="_blank" rel="noopener noreferrer" className="text-primary font-bold hover:underline">{t('auth.termsAndConditions')}</a>
            </span>
          </label>
          {errors.agreeToTerms && (
            <p className="text-red-500 text-sm mt-1 font-ibm-plex">{errors.agreeToTerms}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-primary text-white py-3 rounded-lg font-beiruti font-semibold text-[14px] h-[40px] hover:bg-primary/80 transition-colors whitespace-nowrap cursor-pointer shadow-md disabled:bg-primary/40 disabled:cursor-not-allowed"
        >
          {isSubmitting ? t('auth.registeringLoading') : t('auth.submitRegistration')}
        </button>

        {submitError && (
          <p className="text-center font-beiruti text-[16px] text-red-600 mt-3">{submitError}</p>
        )}
      </div>
    </form>
  );
}
