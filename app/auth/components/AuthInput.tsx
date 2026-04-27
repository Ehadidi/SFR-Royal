'use client';

import { useState } from 'react';
import { useLocale } from '../../contexts/LocaleContext';

interface AuthInputProps {
  label: string;
  type?: 'text' | 'tel' | 'email' | 'password';
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  name?: string;
  showTogglePassword?: boolean;
  required?: boolean;
  countryCode?: string;
  iconClassName?: string;
}

export default function AuthInput({
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
  name,
  showTogglePassword = false,
  required = false,
  countryCode,
  iconClassName,
}: AuthInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const { t } = useLocale();

  const inputType = showTogglePassword && showPassword ? 'text' : type;
  const showCountryCode = type === 'tel' && !!countryCode;

  // Get icon based on input type
  const getIcon = () => {
    if (type === 'tel' && !showCountryCode) {
      return <i className="ri-smartphone-line text-lg text-[#9CA3AF]" />;
    }
    if (type === 'password') {
      return <i className="ri-lock-line text-lg text-[#9CA3AF]" />;
    }
    if (iconClassName) {
      return <i className={`${iconClassName} text-lg text-[#9CA3AF]`} />;
    }
    return null;
  };

  // Determine text direction based on input type and content
  const getDirection = () => {
    if (type === 'tel') return 'rtl';
    // Check if value contains English characters
    if (value && /^[a-zA-Z0-9\s@._-]+$/.test(value)) return 'ltr';
    return 'rtl';
  };

  return (
    <div className="space-y-2">
      <label
        htmlFor={name}
        className="block font-beiruti font-semibold text-[#0C1A26] text-[14px]"
      >
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      {showCountryCode ? (
        <div className="relative" dir="ltr">
          <input
            type={inputType}
            id={name}
            name={name}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            dir={type === 'tel' ? getDirection() : ''}
            className="w-full h-[40px] pl-[78px] px-4 py-3 pr-11 border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent font-beiruti font-normal text-[#0C1A26] text-[16px] placeholder:text-[#9CA3AF] bg-white"
          />
          <span className="absolute left-0 top-0 flex h-[40px] items-center border-r border-[#E5E7EB] bg-[#F3F4F6] px-3 font-beiruti text-[15px] font-semibold text-[#374151] select-none rounded-l-lg">
            {countryCode}
          </span>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
            <i className="ri-smartphone-line text-lg text-[#9CA3AF]" />
          </div>
        </div>
      ) : (
        <div className="relative">
          <input
            type={inputType}
            id={name}
            name={name}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            // required={required}
            dir={type === 'tel' ? getDirection() : ''}
            className="w-full h-[40px] px-4 py-3 pr-11 border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent font-beiruti font-normal text-[#0C1A26] text-[16px] placeholder:text-[#9CA3AF] bg-white"
          />
          {/* Right Icon */}
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
            {getIcon()}
          </div>

          {/* Left Icon - Toggle Password */}
          {showTogglePassword && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-primary transition-colors"
              aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
            >
              <i className={`ri-${showPassword ? 'eye-off' : 'eye'}-line text-lg`} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
