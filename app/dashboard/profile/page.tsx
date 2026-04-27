'use client';

import { useState, useRef, useEffect } from 'react';
import Portal from '@/app/components/Portal';
import { useLocale } from '@/app/contexts/LocaleContext';
import { useAuth } from '@/app/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import ErrorToast from '@/app/components/ErrorToast';

export default function ProfilePage() {
  const { t } = useLocale();
  const { updateUser } = useAuth();
  const { api } = useApi();

  type ProfileResponse = {
    key: string;
    data: {
      name: string;
      image: string;
      bio: string;
      register_data: { country_code: string; phone: string; full_phone: string };
      store_data: {
        store_image: string;
        store_name: string | null;
        identity_file: string | null;
        commercial_file: string | null;
      };
      bank_data: {
        bank_name: string | null;
        bank_account_name: string | null;
        bank_account_number: string | null;
        iban: string | null;
      };
    };
  };

  const [profileData, setProfileData] = useState<ProfileResponse['data'] | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get<ProfileResponse>('/provider/settings/profile');
        if (res.key === 'success') {
          setProfileData(res.data);
        } else {
          setPageError(t('profile.loadError'));
        }
      } catch {
        setPageError(t('profile.loadError'));
      } finally {
        setPageLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [showBasicInfoModal, setShowBasicInfoModal] = useState(false);
  const [basicInfoEdit, setBasicInfoEdit] = useState({
    name: '',
    image: null as string | null,
  });
  const [basicInfoImageFile, setBasicInfoImageFile] = useState<File | null>(null);
  const [basicInfoLoading, setBasicInfoLoading] = useState(false);
  const [basicInfoError, setBasicInfoError] = useState('');
  const imageInputRef = useRef<HTMLInputElement>(null);

  // ── Bio Modal State ────────────────────────────────────────────────────────
  const [showBioModal, setShowBioModal] = useState(false);
  const [bioEdit, setBioEdit] = useState('');
  const [bioLoading, setBioLoading] = useState(false);

  // ── Bank Modal State ───────────────────────────────────────────────────────
  const [showBankModal, setShowBankModal] = useState(false);
  const [bankEdit, setBankEdit] = useState({ bank_name: '', bank_account_name: '', bank_account_number: '', iban: '' });
  const [bankLoading, setBankLoading] = useState(false);
  const [bankError, setBankError] = useState('');
  const [bankFieldErrors, setBankFieldErrors] = useState<Partial<Record<keyof typeof bankEdit, string>>>({});

  // ── Documents State ────────────────────────────────────────────────────────
  const [deletingDoc, setDeletingDoc] = useState<string | null>(null);
  const [docUploadLoading, setDocUploadLoading] = useState<string | null>(null);
  const [docError, setDocError] = useState('');
  const identityFileRef = useRef<HTMLInputElement>(null);
  const commercialFileRef = useRef<HTMLInputElement>(null);
  const [bioError, setBioError] = useState('');

  const handleSaveBio = async () => {
    setBioLoading(true);
    setBioError('');
    try {
      const fd = new FormData();
      fd.append('bio', bioEdit);
      const res = await api.post<{ key: string; msg: string }>('/provider/settings/update-bio', fd);
      if (res.key === 'success') {
        setProfileData(prev => prev ? { ...prev, bio: bioEdit } : prev);
        setShowBioModal(false);
        showSuccess(t('profile.successSaveBio'));
      } else {
        setBioError(res.msg || t('profile.saveError'));
      }
    } catch (err: unknown) {
      setBioError(err instanceof Error ? err.message : t('profile.saveError'));
    } finally {
      setBioLoading(false);
    }
  };

  // ── Bank Handler ───────────────────────────────────────────────────────────
  const handleSaveBank = async () => {
    setBankError('');
    setBankFieldErrors({});
    const bankName = bankEdit.bank_name.trim();
    const accountHolder = bankEdit.bank_account_name.trim();
    const accountNumber = bankEdit.bank_account_number.replace(/\D/g, '');
    const iban = bankEdit.iban.trim().toUpperCase().replace(/\s+/g, '');

    const nextErrors: Partial<Record<keyof typeof bankEdit, string>> = {};
    if (!bankName) nextErrors.bank_name = t('profile.bankNameRequired');
    if (!accountHolder) nextErrors.bank_account_name = t('profile.accountHolderRequired');
    if (!accountNumber || accountNumber.length < 8 || accountNumber.length > 18) {
      nextErrors.bank_account_number = t('profile.bankAccountInvalid');
    }
    if (!/^SA\d{22}$/.test(iban)) {
      nextErrors.iban = t('profile.ibanInvalid');
    }

    if (Object.keys(nextErrors).length > 0) {
      setBankFieldErrors(nextErrors);
      return;
    }

    setBankLoading(true);
    try {
      const fd = new FormData();
      fd.append('bank_name', bankName);
      fd.append('bank_account_name', accountHolder);
      fd.append('bank_account_number', accountNumber);
      fd.append('iban', iban);
      const res = await api.post<{ key: string; msg: string }>('/provider/settings/update-bank-info', fd);
      if (res.key === 'success') {
        setProfileData(prev => prev ? {
          ...prev,
          bank_data: {
            bank_name: bankName || prev.bank_data.bank_name,
            bank_account_name: accountHolder || prev.bank_data.bank_account_name,
            bank_account_number: accountNumber || prev.bank_data.bank_account_number,
            iban: iban || prev.bank_data.iban,
          }
        } : prev);
        setShowBankModal(false);
        showSuccess(t('profile.successSaveBank'));
      } else {
        setBankError(res.msg || t('profile.saveError'));
      }
    } catch (err: unknown) {
      setBankError(err instanceof Error ? err.message : t('profile.saveError'));
    } finally {
      setBankLoading(false);
    }
  };
  // ──────────────────────────────────────────────────────────────────────────

  // ── Documents Handlers ─────────────────────────────────────────────────────
  const handleDocUpload = async (docKey: string, file: File) => {
    setDocUploadLoading(docKey);
    setDocError('');
    try {
      const fd = new FormData();
      fd.append(docKey, file);
      const res = await api.post<{ key: string; msg: string; data?: { store_data?: Record<string, string> } }>(
        '/provider/settings/update-documents', fd
      );
      if (res.key === 'success') {
        const fallbackUrl = URL.createObjectURL(file);
        setProfileData(prev => prev ? {
          ...prev,
          store_data: {
            ...prev.store_data,
            [docKey]: res.data?.store_data?.[docKey] ?? fallbackUrl
          }
        } : prev);
        setDeletingDoc(null);
        showSuccess(t('profile.docUpdateSuccess'));
      } else {
        setDocError(res.msg || t('profile.saveError'));
      }
    } catch (err: unknown) {
      setDocError(err instanceof Error ? err.message : t('profile.saveError'));
    } finally {
      setDocUploadLoading(null);
    }
  };
  // ──────────────────────────────────────────────────────────────────────────

  // ── Change Phone State ─────────────────────────────────────────────────────
  const OTP_LENGTH = 4;
  const OTP_SECONDS = 60;

  type ChangePhoneStep = 'idle' | 'otp-old' | 'new-phone' | 'otp-new' | 'success';
  const [changePhoneStep, setChangePhoneStep] = useState<ChangePhoneStep>('idle');
  const [changePhoneOtp, setChangePhoneOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [changePhoneSecondsLeft, setChangePhoneSecondsLeft] = useState(OTP_SECONDS);
  const [changePhoneTimerKey, setChangePhoneTimerKey] = useState(0);
  const [newPhone, setNewPhone] = useState('');
  const [oldPhoneCode, setOldPhoneCode] = useState('');
  const [changePhoneLoading, setChangePhoneLoading] = useState(false);
  const [changePhoneError, setChangePhoneError] = useState('');
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (changePhoneStep !== 'otp-old' && changePhoneStep !== 'otp-new') return;
    setChangePhoneSecondsLeft(OTP_SECONDS);
    const timer = setInterval(() => {
      setChangePhoneSecondsLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [changePhoneTimerKey, changePhoneStep]);

  const formatOtpTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const resetChangePhone = () => {
    setChangePhoneStep('idle');
    setChangePhoneOtp(Array(OTP_LENGTH).fill(''));
    setNewPhone('');
    setOldPhoneCode('');
    setChangePhoneError('');
    setChangePhoneLoading(false);
  };

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...changePhoneOtp];
    next[index] = digit;
    setChangePhoneOtp(next);
    if (digit && index < OTP_LENGTH - 1) otpInputRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !changePhoneOtp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill('');
    pasted.split('').forEach((c, i) => { next[i] = c; });
    setChangePhoneOtp(next);
    otpInputRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleChangePhoneStart = async () => {
    setChangePhoneLoading(true);
    setChangePhoneError('');
    try {
      const res = await api.post<{ key: string; msg: string }>(
        '/provider/settings/change-phone-send-code-to-old-phone'
      );
      if (res.key === 'success') {
        setChangePhoneOtp(Array(OTP_LENGTH).fill(''));
        setChangePhoneTimerKey(k => k + 1);
        setChangePhoneStep('otp-old');
      } else {
        setChangePhoneError(res.msg || t('profile.cpError'));
      }
    } catch (err: unknown) {
      setChangePhoneError(err instanceof Error ? err.message : t('profile.cpError'));
    } finally {
      setChangePhoneLoading(false);
    }
  };

  const handleOtpSubmit = async () => {
    const code = changePhoneOtp.join('');
    if (code.length !== OTP_LENGTH) return;
    setChangePhoneLoading(true);
    setChangePhoneError('');
    try {
      if (changePhoneStep === 'otp-old') {
        const fd = new FormData();
        fd.append('code', code);
        const res = await api.post<{ key: string; msg: string }>(
          '/provider/settings/change-phone-old-phone-check-code', fd
        );
        if (res.key === 'success') {
          setOldPhoneCode(code);
          setChangePhoneOtp(Array(OTP_LENGTH).fill(''));
          setChangePhoneStep('new-phone');
        } else {
          setChangePhoneError(res.msg || t('profile.cpError'));
        }
      } else if (changePhoneStep === 'otp-new') {
        const fd = new FormData();
        fd.append('code', code);
        fd.append('country_code', '966');
        fd.append('phone', newPhone);
        const res = await api.post<{ key: string; msg: string }>(
          '/provider/settings/change-phone-new-phone-check-code', fd
        );
        if (res.key === 'success') {
          setChangePhoneStep('success');
        } else {
          setChangePhoneError(res.msg || t('profile.cpError'));
        }
      }
    } catch (err: unknown) {
      setChangePhoneError(err instanceof Error ? err.message : t('profile.cpError'));
    } finally {
      setChangePhoneLoading(false);
    }
  };

  const handleNewPhoneSubmit = async () => {
    if (!newPhone.trim()) {
      setChangePhoneError(t('profile.cpPhoneRequired'));
      return;
    }
    setChangePhoneLoading(true);
    setChangePhoneError('');
    try {
      const fd = new FormData();
      fd.append('code', oldPhoneCode);
      fd.append('country_code', '966');
      fd.append('phone', newPhone);
      const res = await api.post<{ key: string; msg: string }>(
        '/provider/settings/change-phone-send-code-to-new-phone', fd
      );
      if (res.key === 'success') {
        setChangePhoneOtp(Array(OTP_LENGTH).fill(''));
        setChangePhoneTimerKey(k => k + 1);
        setChangePhoneStep('otp-new');
      } else {
        setChangePhoneError(res.msg || t('profile.cpError'));
      }
    } catch (err: unknown) {
      setChangePhoneError(err instanceof Error ? err.message : t('profile.cpError'));
    } finally {
      setChangePhoneLoading(false);
    }
  };

  const handleResendCode = async () => {
    setChangePhoneError('');
    try {
      const fd = new FormData();
      const isOldStep = changePhoneStep === 'otp-old';
      fd.append('country_code', '966');
      fd.append('phone', isOldStep
        ? (profileData?.register_data.phone ?? '')
        : newPhone
      );
      const res = await api.post<{ key: string; msg: string }>(
        '/provider/settings/change-phone-resend-code', fd
      );
      if (res.key === 'success') {
        setChangePhoneTimerKey(k => k + 1);
      } else {
        setChangePhoneError(res.msg || t('profile.cpError'));
      }
    } catch (err: unknown) {
      setChangePhoneError(err instanceof Error ? err.message : t('profile.cpError'));
    }
  };
  // ──────────────────────────────────────────────────────────────────────────

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBasicInfoImageFile(file);
    setBasicInfoEdit(prev => ({ ...prev, image: URL.createObjectURL(file) }));
  };

  const handleSaveBasicInfo = async () => {
    setBasicInfoLoading(true);
    setBasicInfoError('');
    try {
      const formData = new FormData();
      formData.append('name', basicInfoEdit.name);
      if (basicInfoImageFile) {
        formData.append('store_image', basicInfoImageFile);
      }
      const res = await api.post<{ key: string; msg: string }>('/provider/settings/update-basic-info', formData);
      if (res.key === 'success') {
        setProfileData(prev => prev ? {
          ...prev,
          name: basicInfoEdit.name,
          store_data: {
            ...prev.store_data,
            store_image: basicInfoEdit.image || prev.store_data.store_image,
          },
        } : prev);
        // Update AuthContext so TopBar and other components reflect the changes
        updateUser({
          name: basicInfoEdit.name,
          store_image: basicInfoEdit.image || undefined,
        });
        setShowBasicInfoModal(false);
        setBasicInfoImageFile(null);
        showSuccess(t('profile.successSaveProfile'));
      } else {
        setBasicInfoError(res.msg || t('profile.saveError'));
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('profile.saveError');
      setBasicInfoError(msg);
    } finally {
      setBasicInfoLoading(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setShowSuccessModal(true);
  };

  const handleChangePassword = async () => {
    setPasswordError('');
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      setPasswordError(t('profile.passwordFieldsRequired'));
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError(t('profile.passwordMismatch'));
      return;
    }
    setPasswordLoading(true);
    try {
      const fd = new FormData();
      fd.append('old_password', passwordData.currentPassword);
      fd.append('password', passwordData.newPassword);
      const res = await api.post<{ key: string; msg: string }>('/provider/settings/update-password', fd);
      if (res.key === 'success') {
        setShowPasswordModal(false);
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        showSuccess(t('profile.successChangePassword'));
      } else {
        setPasswordError(res.msg || t('profile.saveError'));
      }
    } catch (err: unknown) {
      setPasswordError(err instanceof Error ? err.message : t('profile.saveError'));
    } finally {
      setPasswordLoading(false);
    }
  };

  const getStatusStyle = (status: string) => {
    if (status === 'approved') return 'bg-green-100 text-green-700';
    if (status === 'pending') return 'bg-yellow-100 text-yellow-700';
    return 'bg-red-100 text-red-700';
  };

  const getStatusLabel = (status: string) => {
    if (status === 'approved') return t('profile.statusApproved');
    if (status === 'pending') return t('profile.statusPending');
    return t('profile.statusRejected');
  };

  if (pageLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <i className="ri-loader-4-line animate-spin text-3xl text-primary"></i>
      </div>
    );
  }

  if (pageError || !profileData) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <p>{pageError || t('profile.loadError')}</p>
      </div>
    );
  }

  return (
    <div className="">

      {/* Page header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
        <div className="text-left">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0C1A26]">{t('profile.title')}</h1>
          <p className="text-gray-500 mt-1 text-sm">{t('profile.subtitle')}</p>
        </div>
        <button
          onClick={() => setShowPasswordModal(true)}
          className="flex items-center w-[270px] justify-center gap-2 px-5 py-2 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap text-sm font-medium"
        >
          <i className="ri-lock-password-line"></i>
          {t('profile.changePassword')}
        </button>
      </div>

      <div className="space-y-5">

        {/* Card 1: Basic info */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <img src="/images/id-icon.png" alt="" className="w-8 h-8 object-contain" />
              <h2 className="text-xl font-bold text-[#0C1A26]">{t('profile.basicInfo')}</h2>
            </div>
            <button
              onClick={() => { setBasicInfoEdit({ name: profileData.name, image: profileData.store_data.store_image }); setShowBasicInfoModal(true); }}
              className="px-4 py-1 border font-bold border-primary text-primary text-sm rounded-md hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t('profile.edit')}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* Profile photo - left */}
            <div className="flex-shrink-0 flex flex-col items-center gap-2">
              <span className="text-xs text-gray-500 hover:text-primary transition-colors cursor-pointer whitespace-nowrap">
                {t('profile.logoImage')}
              </span>
              <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 border-2 border-gray-200 flex items-center justify-center">
                {profileData.store_data.store_image ? (
                  <img src={profileData.store_data.store_image} alt={profileData.name} className="w-full h-full object-cover" />
                ) : (
                  <i className="ri-user-3-line text-4xl text-gray-400"></i>
                )}
              </div>
            </div>

            {/* Name field - right */}
            <div className="flex-1 w-full">
              <label className="block text-md mb-2">{t('profile.nameLabel')}</label>
              <div className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg">
                <i className="ri-user-3-line text-gray-400 text-base flex-shrink-0"></i>
                <span className="flex-1 text-sm font-medium text-[#0C1A26]">{profileData.name}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Phone */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <img src="/images/phone-icon.png" alt="" className="w-8 h-8 object-contain" />
              <h2 className="text-xl font-bold text-[#0C1A26]">{t('profile.phoneSection')}</h2>
            </div>
            <button
              onClick={handleChangePhoneStart}
              disabled={changePhoneLoading && changePhoneStep === 'idle'}
              className="px-4 py-1 border font-bold border-primary text-primary text-sm rounded-md hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 flex items-center gap-1"
            >
              {changePhoneLoading && changePhoneStep === 'idle' && <i className="ri-loader-4-line animate-spin text-xs"></i>}
              {t('profile.changePhone')}
            </button>
          </div>

          <div>
            <label className="block text-sm text-gray-500 mb-2 text-right">{t('profile.phoneLabel')}</label>
            <div className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg">
              <i className="ri-smartphone-line text-gray-400 text-sm"></i>
              <span className="text-sm font-medium text-[#0C1A26]" dir="ltr">+{profileData.register_data.full_phone}</span>
            </div>
          </div>
        </div>

        {/* Card 3: Bank data */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <img src="/images/credit-icon.png" alt="" className="w-8 h-8 object-contain" />
              <h2 className="text-xl font-bold text-[#0C1A26]">{t('profile.bankSection')}</h2>
            </div>
            <button
              onClick={() => {
                setBankEdit({
                  bank_name: profileData.bank_data.bank_name || '',
                  bank_account_name: profileData.bank_data.bank_account_name || '',
                  bank_account_number: profileData.bank_data.bank_account_number || '',
                  iban: profileData.bank_data.iban || '',
                });
                setBankError('');
                setBankFieldErrors({});
                setShowBankModal(true);
              }}
              className="px-4 py-1 border font-bold border-primary text-primary text-sm rounded-lg hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t('profile.changeBankData')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            <div>
              <p className="text-sm text-gray-500 mb-1.5 text-right">{t('profile.bankName')}</p>
              <div className="flex items-center justify-between px-3 py-2.5 border border-gray-200 rounded-lg">
                <img src="/images/bank-input.png" alt="" className="w-5 h-5 object-contain flex-shrink-0 opacity-60" />
                <span className="text-sm text-[#0C1A26] text-right flex-1 mx-2">{profileData.bank_data.bank_name || '—'}</span>
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1.5 text-right">{t('profile.accountHolder')}</p>
              <div className="flex items-center justify-between px-3 py-2.5 border border-gray-200 rounded-lg">
                <img src="/images/use-input.png" alt="" className="w-5 h-5 object-contain flex-shrink-0 opacity-60" />
                <span className="text-sm text-[#0C1A26] text-right flex-1 mx-2">{profileData.bank_data.bank_account_name || '—'}</span>
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1.5 text-right">{t('profile.bankAccount')}</p>
              <div className="flex items-center justify-between px-3 py-2.5 border border-gray-200 rounded-lg">
                <img src="/images/id-input.png" alt="" className="w-5 h-5 object-contain flex-shrink-0 opacity-60" />
                <span className="text-sm text-[#0C1A26] text-right flex-1 mx-2" dir="ltr">{profileData.bank_data.bank_account_number || '—'}</span>
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1.5 text-right">{t('profile.iban')}</p>
              <div className="flex items-center justify-between px-3 py-2.5 border border-gray-200 rounded-lg">
                <img src="/images/cards-input.png" alt="" className="w-5 h-5 object-contain flex-shrink-0 opacity-60" />
                <span className="text-sm text-[#0C1A26] text-right flex-1 mx-2" dir="ltr">{profileData.bank_data.iban || '—'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 4: Bio */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <img src="/images/calender-note-icon.png" alt="" className="w-8 h-8 object-contain" />
              <h2 className="text-xl font-bold text-[#0C1A26]">{t('profile.bioSection')}</h2>
            </div>
            <button
              onClick={() => { setBioEdit(profileData.bio || ''); setBioError(''); setShowBioModal(true); }}
              className="px-4 py-1 border font-bold border-primary text-primary text-sm rounded-lg hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t('profile.edit')}
            </button>
          </div>

          <div>
            <label className="block text-sm text-gray-500 mb-2 text-right">{t('profile.bioLabel')}</label>
            <div className="flex items-start gap-2 px-4 py-3 border border-gray-200 rounded-lg justify-end min-h-[60px]">
              <p className="text-sm text-gray-700 leading-relaxed text-right flex-1">{profileData.bio || '—'}</p>
              <img src="/images/calender-note-icon.png" alt="" className="w-5 h-5 object-contain flex-shrink-0 mt-0.5 opacity-50" />
            </div>
          </div>
        </div>

        {/* Card 5: Documents */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <div className="flex items-center justify-start gap-3 mb-6">
            <img src="/images/book-note-icon.png" alt="" className="w-8 h-8 object-contain" />
            <h2 className="text-xl font-bold text-[#0C1A26]">{t('profile.docsSection')}</h2>
          </div>

          {/* hidden file inputs */}
          <input
            ref={identityFileRef}
            type="file"
            accept=".pdf,.doc,.docx"
            className="hidden"
            onChange={e => { if (e.target.files?.[0]) { handleDocUpload('identity_file', e.target.files[0]); e.target.value = ''; } }}
          />
          <input
            ref={commercialFileRef}
            type="file"
            accept=".pdf,.doc,.docx"
            className="hidden"
            onChange={e => { if (e.target.files?.[0]) { handleDocUpload('commercial_file', e.target.files[0]); e.target.value = ''; } }}
          />

          {docError && (
            <div className="mb-3">
              <ErrorToast message={docError} onClose={() => setDocError('')} />
            </div>
          )}

          <div className="space-y-3">
            {([
              { key: 'identity_file', label: t('profile.docIdentity'), ref: identityFileRef, url: profileData.store_data.identity_file },
              { key: 'commercial_file', label: t('profile.docCommercial'), ref: commercialFileRef, url: profileData.store_data.commercial_file },
            ] as Array<{ key: string; label: string; ref: React.RefObject<HTMLInputElement | null>; url: string | null }>).map((doc) => (
              <div key={doc.key}>
                {doc.url ? (
                  /* existing doc row */
                  <div className="flex items-center justify-between p-4 border border-gray-100 rounded-xl">
                    <div className="flex items-center gap-3">
                      <img src="/images/pdf-icon.png" alt="" className="w-8 h-8 object-contain" />
                      <div className="flex flex-col gap-1">
                        <p className="text-sm font-medium text-[#0C1A26]">{doc.label}</p>
                        <a href={doc.url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">
                          {t('profile.viewFile')}
                        </a>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {deletingDoc === doc.key ? (
                        <>
                          <span className="text-xs text-gray-500 whitespace-nowrap">{t('profile.confirmDelete')}</span>
                          <button
                            onClick={() => {
                              setProfileData(prev => prev ? {
                                ...prev,
                                store_data: { ...prev.store_data, [doc.key]: null }
                              } : prev);
                              setDeletingDoc(null);
                            }}
                            className="px-3 py-1.5 bg-red-500 text-white text-xs rounded-lg hover:bg-red-600 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {t('profile.deleteConfirm')}
                          </button>
                          <button
                            onClick={() => setDeletingDoc(null)}
                            className="px-3 py-1.5 border border-gray-300 text-gray-600 text-xs rounded-lg hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {t('profile.cancel')}
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => doc.ref.current?.click()}
                            disabled={docUploadLoading === doc.key}
                            className="flex items-center gap-1.5 px-3 py-1 bg-[#D8E8F3] text-primary text-[15px] rounded-sm hover:bg-[#c4d9ec] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                          >
                            {docUploadLoading === doc.key
                              ? <i className="ri-loader-4-line animate-spin text-sm"></i>
                              : ''
                            }
                            {t('profile.updateDoc')}
                          </button>
                          <button
                            onClick={() => setDeletingDoc(doc.key)}
                            disabled={docUploadLoading === doc.key}
                            className="flex items-center justify-center w-8 h-8 bg-red-50 text-red-500 rounded-lg hover:bg-red-100 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <i className="ri-delete-bin-line text-sm"></i>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  /* empty slot — dashed upload */
                  <button
                    onClick={() => doc.ref.current?.click()}
                    disabled={!!docUploadLoading}
                    className="w-full py-3 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 hover:border-primary hover:text-primary transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <div className="flex items-center justify-center gap-2">
                      {docUploadLoading === doc.key
                        ? <i className="ri-loader-4-line animate-spin text-xl"></i>
                        : <i className="ri-upload-cloud-line text-xl"></i>
                      }
                      <span className="text-sm">{doc.label}</span>
                    </div>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Edit basic info modal */}
      <Portal>
        {showBasicInfoModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl border border-gray-100 w-full max-w-2xl p-6 shadow-xl">

              {/* Header — same as card header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <img src="/images/id-icon.png" alt="" className="w-8 h-8 object-contain" />
                  <h3 className="text-xl font-bold text-[#0C1A26]">{t('profile.basicInfo')}</h3>
                </div>
              </div>

              {/* Content — same layout as card body */}
              <div className="flex flex-col sm:flex-row items-center gap-6 mb-6">
                {/* Profile photo - left */}
                <div className="flex-shrink-0 flex flex-col items-center gap-2">
                  <span className="text-xs text-gray-500">{t('profile.logoImage')}</span>
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 border-2 border-gray-200 flex items-center justify-center">
                    {basicInfoEdit.image ? (
                      <img src={basicInfoEdit.image} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <i className="ri-user-3-line text-4xl text-gray-400"></i>
                    )}
                  </div>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/jpg,image/jpeg,image/png"
                    className="hidden"
                    onChange={handleImageSelect}
                  />
                  <button
                    onClick={() => imageInputRef.current?.click()}
                    className="text-xs text-primary border border-primary px-3 py-1 rounded-md hover:bg-[#EBF3FA] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t('profile.changePhoto')}
                  </button>
                </div>

                {/* Name field - right */}
                <div className="flex-1 w-full">
                  <label className="block text-md mb-2">{t('profile.nameLabel')}</label>
                  <div className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                    <i className="ri-user-3-line text-gray-400 text-base flex-shrink-0"></i>
                    <input
                      type="text"
                      value={basicInfoEdit.name}
                      onChange={(e) => setBasicInfoEdit({ ...basicInfoEdit, name: e.target.value })}
                      className="flex-1 text-sm font-medium text-[#0C1A26] outline-none bg-transparent"
                    />
                  </div>
                </div>
              </div>

              {basicInfoError && (
                <ErrorToast message={basicInfoError} onClose={() => setBasicInfoError('')} />
              )}

              {/* Action buttons */}
              <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
                <button
                  onClick={handleSaveBasicInfo}
                  disabled={basicInfoLoading}
                  className="w-[200px] justify-center flex items-center gap-2 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {basicInfoLoading && <i className="ri-loader-4-line animate-spin"></i>}
                  {t('profile.saveChanges')}
                </button>
                <button
                  onClick={() => { setShowBasicInfoModal(false); setBasicInfoError(''); setBasicInfoImageFile(null); }}
                  disabled={basicInfoLoading}
                  className="px-5 py-2.5 border border-[#D5E6F4] text-gray-700 rounded-lg text-sm font-medium bg-[#D5E6F4] cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  {t('profile.cancel')}
                </button>
              </div>
            </div>
          </div>
        )}
      </Portal>

      {/* Change password modal */}
      <Portal>
        {showPasswordModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-3xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-6">
                {/* <button onClick={() => { setShowPasswordModal(false); setPasswordError(''); }} className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-lg cursor-pointer">
                  <i className="ri-close-line text-xl text-gray-600"></i>
                </button> */}
                <h3 className="text-xl font-bold text-[#0C1A26]">{t('profile.passwordSection')}</h3>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">{t('profile.currentPassword')}</label>
                  <input
                    type="password"
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                    placeholder={t('profile.currentPasswordPlaceholder')}
                    disabled={passwordLoading}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm text-right disabled:opacity-60"
                    dir="rtl"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">{t('profile.newPassword')}</label>
                  <input
                    type="password"
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                    placeholder={t('profile.newPasswordPlaceholder')}
                    disabled={passwordLoading}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm text-right disabled:opacity-60"
                    dir="rtl"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">{t('profile.confirmNewPassword')}</label>
                  <input
                    type="password"
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                    placeholder={t('profile.confirmNewPasswordPlaceholder')}
                    disabled={passwordLoading}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm text-right disabled:opacity-60"
                    dir="rtl"
                  />
                </div>
                {passwordError && (
                  <p className="text-red-500 text-sm text-right flex items-center justify-end gap-1">
                    <span>{passwordError}</span>
                    <i className="ri-error-warning-line"></i>
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={handleChangePassword}
                  disabled={passwordLoading}
                  className="w-[200px] justify-center flex items-center gap-2 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {passwordLoading && <i className="ri-loader-4-line animate-spin"></i>}
                  {t('profile.changePasswordBtn')}
                </button>
                <button
                  onClick={() => { setShowPasswordModal(false); setPasswordError(''); }}
                  disabled={passwordLoading}
                  className="px-5 py-2.5 border border-[#D5E6F4] text-gray-700 rounded-lg text-sm font-medium bg-[#D5E6F4] cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  {t('profile.cancel')}
                </button>
              </div>
            </div>
          </div>
        )}
      </Portal>

      {/* ── Bio Edit Modal ───────────────────────────────────── */}
      <Portal>
        {showBioModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl border border-gray-100 w-full max-w-4xl p-6 shadow-xl">

              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <img src="/images/calender-note-icon.png" alt="" className="w-8 h-8 object-contain" />
                  <h3 className="text-xl font-bold text-[#0C1A26]">{t('profile.bioSection')}</h3>
                </div>
                {/* <button
                  onClick={() => { setShowBioModal(false); setBioError(''); }}
                  className="px-4 py-2 border border-gray-300 text-gray-500 text-sm rounded-md hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  <i className="ri-close-line"></i>
                </button> */}
              </div>

              {/* Textarea */}
              <div className="mb-5">
                <label className="block text-sm text-gray-500 mb-2 text-right">{t('profile.bioLabel')}</label>
                <textarea
                  value={bioEdit}
                  onChange={e => { setBioEdit(e.target.value); setBioError(''); }}
                  maxLength={500}
                  rows={5}
                  className="w-full px-4 py-3 h-[100px] border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm text-right resize-none"
                  placeholder={t('profile.bioPlaceholder')}
                />
                <p className="text-xs text-gray-400 text-left mt-1">{bioEdit.length}/500</p>
              </div>

              {bioError && (
                <ErrorToast message={bioError} onClose={() => setBioError('')} />
              )}

              {/* Buttons */}
              <div className="flex gap-3 pt-4 border-t justify-end border-gray-100">
                <button
                  onClick={handleSaveBio}
                  disabled={bioLoading}
                  className="w-[200px] flex items-center justify-center gap-2 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {bioLoading && <i className="ri-loader-4-line animate-spin"></i>}
                  {t('profile.saveChanges')}
                </button>
                <button
                  onClick={() => { setShowBioModal(false); setBioError(''); }}
                  disabled={bioLoading}
                  className="px-5 py-2.5 border border-[#D5E6F4] text-gray-700 rounded-lg text-sm font-medium bg-[#D5E6F4] cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  {t('profile.cancel')}
                </button>
              </div>
            </div>
          </div>
        )}
      </Portal>

      {/* ── Bank Edit Modal ───────────────────────────────────── */}
      <Portal>
        {showBankModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl border border-gray-100 w-full max-w-4xl p-6 shadow-xl">

              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <img src="/images/credit-icon.png" alt="" className="w-8 h-8 object-contain" />
                  <h3 className="text-xl font-bold text-[#0C1A26]">{t('profile.changeBankData')}</h3>
                </div>
                {/* <button
                  onClick={() => { setShowBankModal(false); setBankError(''); }}
                  className="px-4 py-2 border border-gray-300 text-gray-500 text-sm rounded-md hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  <i className="ri-close-line"></i>
                </button> */}
              </div>

              {/* Fields */}
              <div className="space-y-4 mb-5">
                <div>
                  <label className="block text-sm text-gray-500 mb-1.5 text-right">{t('profile.accountHolder')}</label>
                  <div className="flex items-center gap-2 px-3 py-2.5 border border-gray-200 rounded-lg focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                    <img src="/images/use-input.png" alt="" className="w-3 h-3 object-contain flex-shrink-0 opacity-60" />
                    <input
                      type="text"
                      value={bankEdit.bank_account_name}
                      onChange={e => {
                        setBankEdit(p => ({ ...p, bank_account_name: e.target.value }));
                        if (bankFieldErrors.bank_account_name) {
                          setBankFieldErrors(prev => ({ ...prev, bank_account_name: '' }));
                        }
                      }}
                      className="flex-1 text-sm text-right outline-none bg-transparent"
                      dir="rtl"
                    />
                  </div>
                  {bankFieldErrors.bank_account_name && (
                    <p className="text-red-500 text-sm mt-1 text-right">{bankFieldErrors.bank_account_name}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-gray-500 mb-1.5 text-right">{t('profile.iban')}</label>
                  <div className="flex items-center gap-2 px-3 py-2.5 border border-gray-200 rounded-lg focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                    <img src="/images/cards-input.png" alt="" className="w-3 h-3 object-contain flex-shrink-0 opacity-60" />
                    <input
                      type="text"
                      value={bankEdit.iban}
                      onChange={e => {
                        setBankEdit(p => ({ ...p, iban: e.target.value }));
                        if (bankFieldErrors.iban) {
                          setBankFieldErrors(prev => ({ ...prev, iban: '' }));
                        }
                      }}
                      className="flex-1 text-sm outline-none bg-transparent text-right"
                      dir="ltr"
                      placeholder="SA..."
                    />
                  </div>
                  {bankFieldErrors.iban && (
                    <p className="text-red-500 text-sm mt-1 text-right">{bankFieldErrors.iban}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-gray-500 mb-1.5 text-right">{t('profile.bankName')}</label>
                  <div className="flex items-center gap-2 px-3 py-2.5 border border-gray-200 rounded-lg focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                    <img src="/images/bank-input.png" alt="" className="w-3 h-3 object-contain flex-shrink-0 opacity-60" />
                    <input
                      type="text"
                      value={bankEdit.bank_name}
                      onChange={e => {
                        setBankEdit(p => ({ ...p, bank_name: e.target.value }));
                        if (bankFieldErrors.bank_name) {
                          setBankFieldErrors(prev => ({ ...prev, bank_name: '' }));
                        }
                      }}
                      className="flex-1 text-sm  text-rightoutline-none bg-transparent"
                      dir="rtl"
                    />
                  </div>
                  {bankFieldErrors.bank_name && (
                    <p className="text-red-500 text-sm mt-1 text-right">{bankFieldErrors.bank_name}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-gray-500 mb-1.5 text-right">{t('profile.bankAccount')}</label>
                  <div className="flex items-center gap-2 px-3 py-2.5 border border-gray-200 rounded-lg focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                    <img src="/images/id-input.png" alt="" className="w-3 h-3 object-contain flex-shrink-0 opacity-60" />
                    <input
                      type="text"
                      value={bankEdit.bank_account_number}
                      onChange={e => {
                        setBankEdit(p => ({ ...p, bank_account_number: e.target.value }));
                        if (bankFieldErrors.bank_account_number) {
                          setBankFieldErrors(prev => ({ ...prev, bank_account_number: '' }));
                        }
                      }}
                      className="flex-1 text-sm outline-none bg-transparent text-right"
                      dir="ltr"
                    />
                  </div>
                  {bankFieldErrors.bank_account_number && (
                    <p className="text-red-500 text-sm mt-1 text-right">{bankFieldErrors.bank_account_number}</p>
                  )}
                </div>
              </div>

              {bankError && (
                <div className="mb-4">
                  <ErrorToast message={bankError} onClose={() => setBankError('')} />
                </div>
              )}

              {/* Buttons */}
              <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
                <button
                  onClick={handleSaveBank}
                  disabled={bankLoading}
                  className="w-[200px] flex items-center justify-center gap-2 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/80 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {bankLoading && <i className="ri-loader-4-line animate-spin"></i>}
                  {t('profile.saveChanges')}
                </button>
                <button
                  onClick={() => { setShowBankModal(false); setBankError(''); setBankFieldErrors({}); }}
                  disabled={bankLoading}
                  className="px-6 py-2.5 border border-[#D5E6F4] text-gray-700 rounded-lg text-sm font-medium bg-[#D5E6F4] cursor-pointer disabled:opacity-50"
                >
                  {t('profile.cancel')}
                </button>
              </div>
            </div>
          </div>
        )}
      </Portal>

      {/* ── Change Phone: OTP Modal (step otp-old & otp-new) ─── */}
      <Portal>
        {(changePhoneStep === 'otp-old' || changePhoneStep === 'otp-new') && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-3xl p-8 shadow-xl text-center">

              <h3 className="text-2xl font-bold text-[#0C1A26] mb-3">{t('profile.cpOtpTitle')}</h3>
              <p className="text-sm text-gray-500 mb-8">
                {t('profile.cpOtpSubtitle')}{' '}
                <span className="font-semibold text-[#0C1A26]" dir="ltr">
                  +966 {changePhoneStep === 'otp-old'
                    ? profileData?.register_data.phone
                    : newPhone}
                </span>
                {'. '}{t('profile.cpOtpEnterCode')}
              </p>

              {/* OTP inputs */}
              <div className="flex items-center justify-center gap-3 mb-6" dir="ltr">
                {changePhoneOtp.map((digit, i) => (
                  <input
                    key={i}
                    ref={el => { otpInputRefs.current[i] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={e => handleOtpChange(i, e.target.value)}
                    onKeyDown={e => handleOtpKeyDown(i, e)}
                    onPaste={handleOtpPaste}
                    className={`h-[52px] w-[52px] rounded-xl border-2 text-center text-xl font-semibold text-[#0C1A26] outline-none transition ${digit
                      ? 'border-primary bg-white'
                      : 'border-[#D7E2EC] bg-[#EAF0F5] focus:border-primary focus:bg-white'
                      }`}
                  />
                ))}
              </div>

              {/* Timer / Resend */}
              {changePhoneSecondsLeft > 0 ? (
                <p className="text-sm text-[#222B38] mb-6">
                  {t('profile.cpOtpExpires')}{' '}
                  <span className="font-semibold text-primary" dir="ltr">
                    {formatOtpTime(changePhoneSecondsLeft)}
                  </span>
                </p>
              ) : (
                <div className="mb-6">
                  <button
                    type="button"
                    onClick={handleResendCode}
                    className="text-sm text-primary hover:underline cursor-pointer"
                  >
                    {t('profile.cpOtpResend')}
                  </button>
                </div>
              )}

              {changePhoneError && (
                <p className="text-red-500 text-sm mb-4 flex items-center justify-center gap-1">
                  <i className="ri-error-warning-line"></i>
                  {changePhoneError}
                </p>
              )}

              <button
                onClick={handleOtpSubmit}
                disabled={changePhoneOtp.join('').length !== OTP_LENGTH || changePhoneLoading}
                className="w-full py-3 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/80 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {changePhoneLoading && <i className="ri-loader-4-line animate-spin"></i>}
                {t('profile.cpOtpVerify')}
              </button>
            </div>
          </div>
        )}
      </Portal>

      {/* ── Change Phone: New Phone Modal (step new-phone) ───── */}
      <Portal>
        {changePhoneStep === 'new-phone' && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-3xl p-8 shadow-xl">

              <h3 className="text-2xl font-bold text-[#0C1A26] mb-2 text-center">{t('profile.cpNewPhoneTitle')}</h3>
              <p className="text-sm text-gray-500 mb-8 text-center">{t('profile.cpNewPhoneSubtitle')}</p>

              <div className="mb-6">
                <label className="block text-sm font-medium text-[#0C1A26] mb-2 text-right">
                  {t('profile.cpNewPhoneLabel')} <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center border border-gray-200 rounded-md overflow-hidden focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                  {/* Phone icon */}
                  <img src="/images/phone-icon.png" alt="" className="w-5 h-5 object-contain mx-3 flex-shrink-0 opacity-40" />
                  {/* Number input */}
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={newPhone}
                    onChange={e => { setNewPhone(e.target.value.replace(/\D/g, '')); setChangePhoneError(''); }}
                    placeholder={t('profile.cpNewPhonePlaceholder')}
                    className="flex-1 px-3 py-2 text-sm outline-none bg-transparent text-right"
                  />
                </div>
              </div>

              {changePhoneError && (
                <p className="text-red-500 text-sm mb-4 flex items-center justify-end gap-1">
                  <span>{changePhoneError}</span>
                  <i className="ri-error-warning-line"></i>
                </p>
              )}

              <button
                onClick={handleNewPhoneSubmit}
                disabled={changePhoneLoading}
                className="w-full py-3 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/80 transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {changePhoneLoading && <i className="ri-loader-4-line animate-spin"></i>}
                {t('profile.cpNewPhoneConfirm')}
              </button>
            </div>
          </div>
        )}
      </Portal>

      {/* ── Change Phone: Success Modal (step success) ────────── */}
      <Portal>
        {changePhoneStep === 'success' && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-10 text-center">
              <div className="w-20 h-20 rounded-full bg-primary/10 border-4 border-primary/20 flex items-center justify-center mx-auto mb-6">
                <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center">
                  <i className="ri-check-line text-3xl text-white"></i>
                </div>
              </div>
              <h3 className="text-2xl font-bold text-[#0C1A26] mb-3">{t('profile.cpSuccessTitle')}</h3>
              <p className="text-gray-500 text-sm mb-8">{t('profile.cpSuccessSubtitle')}</p>
              <button
                onClick={() => {
                  resetChangePhone();
                  setPageLoading(true);
                  api.get<ProfileResponse>('/provider/settings/profile').then(res => {
                    if (res.key === 'success') setProfileData(res.data);
                  }).finally(() => setPageLoading(false));
                }}
                className="w-full py-3 bg-primary text-white rounded-xl text-base font-semibold hover:bg-primary/80 transition-colors cursor-pointer"
              >
                {t('profile.cpSuccessBack')}
              </button>
            </div>
          </div>
        )}
      </Portal>

      {/* Success modal */}
      <Portal>
        {showSuccessModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 flex items-center justify-center bg-green-100 rounded-full mb-4">
                  <i className="ri-check-line text-3xl text-green-600"></i>
                </div>
                <h3 className="text-2xl font-bold text-[#0C1A26] mb-3">{t('profile.successTitle')}</h3>
                <p className="text-gray-600 mb-6">{successMessage}</p>
                <button
                  onClick={() => setShowSuccessModal(false)}
                  className="w-full px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t('profile.ok')}
                </button>
              </div>
            </div>
          </div>
        )}
      </Portal>
    </div>
  );
}
