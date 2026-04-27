'use client';

import { useState, useEffect, useRef } from 'react';
import { useLocale } from '@/app/contexts/LocaleContext';
import { api } from '@/lib/api-client';

interface User {
  id: number;
  name: string;
  phone: string;
  full_phone: string;
}

interface UserMultiSelectProps {
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  error?: boolean;
}

export default function UserMultiSelect({ selectedIds, onChange, error }: UserMultiSelectProps) {
  const { t } = useLocale();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await api.get<{ key: string; data: User[] }>('provider/users');
        if (res.key === 'success' && Array.isArray(res.data)) {
          setUsers(res.data);
        }
      } catch {
        // silently fail; dropdown will be empty
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggle = (id: number) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const remove = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(selectedIds.filter((x) => x !== id));
  };

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.phone.includes(search) ||
      u.full_phone.includes(search)
  );

  const selectedUsers = users.filter((u) => selectedIds.includes(u.id));

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Trigger box */}
      <div
        onClick={() => !loading && setOpen((v) => !v)}
        className={`min-h-[46px] w-full px-3 py-2 border ${
          error ? 'border-red-500' : 'border-gray-200'
        } rounded-lg text-sm cursor-pointer flex flex-wrap gap-1.5 items-center transition-colors ${
          open ? 'border-primary' : 'hover:border-gray-300'
        } ${loading ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'}`}
      >
        {loading ? (
          <span className="text-gray-400 flex items-center gap-2">
            <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin inline-block" />
            {t('userSelect.loading')}
          </span>
        ) : selectedUsers.length === 0 ? (
          <span className="text-gray-400">{t('userSelect.placeholder')}</span>
        ) : (
          selectedUsers.map((u) => (
            <span
              key={u.id}
              className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs rounded-full px-2.5 py-1 font-medium"
            >
              {u.name}
              <button
                type="button"
                onClick={(e) => remove(u.id, e)}
                className="w-3.5 h-3.5 flex items-center justify-center text-primary hover:text-primary/60 transition-colors cursor-pointer"
              >
                <i className="ri-close-line text-xs leading-none"></i>
              </button>
            </span>
          ))
        )}
        {!loading && (
          <i
            className={`ri-arrow-down-s-line text-gray-400 mr-auto transition-transform ${open ? 'rotate-180' : ''}`}
          />
        )}
      </div>

      {/* Dropdown panel */}
      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
          {/* Search */}
          <div className="p-2 border-b border-gray-100">
            <div className="relative">
              <i className="ri-search-line absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('userSelect.searchPlaceholder')}
                className="w-full pr-8 pl-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:border-primary transition-colors text-right"
                onClick={(e) => e.stopPropagation()}
                autoFocus
              />
            </div>
          </div>

          {/* List */}
          <div className="max-h-52 overflow-y-auto">
            {filteredUsers.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-4">{t('userSelect.noResults')}</p>
            ) : (
              filteredUsers.map((u) => {
                const checked = selectedIds.includes(u.id);
                return (
                  <div
                    key={u.id}
                    onClick={() => toggle(u.id)}
                    className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors text-right ${
                      checked ? 'bg-primary/5' : 'hover:bg-gray-50'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                        checked ? 'bg-primary border-primary' : 'border-gray-300'
                      }`}
                    >
                      {checked && <i className="ri-check-line text-white text-xs leading-none" />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#0C1A26] truncate">{u.name}</p>
                      <p className="text-xs text-gray-400">{u.full_phone}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer count */}
          {selectedIds.length > 0 && (
            <div className="px-3 py-2 border-t border-gray-100 bg-gray-50 text-xs text-gray-500 text-right">
              {selectedIds.length} {t('userSelect.selected')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
