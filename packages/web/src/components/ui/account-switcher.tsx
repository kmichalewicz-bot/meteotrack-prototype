'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useView } from '@/lib/view-context';
import { useImpersonation } from '@/lib/impersonation-context';
import { callListUsersForStaff, type UserSummary } from '@/lib/firebase-callable';

export function AccountSwitcher() {
  const { activeView } = useView();
  const { isImpersonating, impersonatedAccount, startImpersonation, stopImpersonation, isLoading } = useImpersonation();

  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const isStaffView = activeView !== 'klient';

  const fetchUsers = useCallback(async (term: string) => {
    setSearching(true);
    try {
      const result = await callListUsersForStaff({ search: term || undefined, limit: 10 });
      setUsers(result.data.users);
    } catch {
      setUsers([]);
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !isStaffView) return;
    fetchUsers(search);
  }, [isOpen, isStaffView]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isOpen || !isStaffView) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchUsers(search), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search, isStaffView]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen]);

  // All hooks above, conditional render below
  if (!isStaffView) return null;

  const handleSelect = async (user: UserSummary) => {
    setIsOpen(false);
    setSearch('');
    await startImpersonation(user.uid);
  };

  const buttonLabel = isImpersonating && impersonatedAccount
    ? impersonatedAccount.user.display_name
    : 'Wybierz klienta';

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => isImpersonating ? stopImpersonation() : setIsOpen(!isOpen)}
        disabled={isLoading}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-body transition-colors ${
          isImpersonating
            ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
            : 'bg-soil-50 border-soil-200 text-soil-700 hover:bg-soil-100'
        }`}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="5" r="2.5" stroke="currentColor" strokeWidth="1.2" />
          <path d="M3 12C3 10 4.8 9 7 9C9.2 9 11 10 11 12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
        <span className="max-w-[140px] truncate">{isLoading ? 'Ladowanie...' : buttonLabel}</span>
        {!isImpersonating && (
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2.5 4L5 6.5L7.5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
        )}
        {isImpersonating && (
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2.5 2.5L7.5 7.5M7.5 2.5L2.5 7.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
        )}
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-1 w-72 bg-white rounded-xl border border-soil-200 shadow-lg z-50 overflow-hidden">
          <div className="p-2 border-b border-soil-100">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Szukaj klienta..."
              className="w-full px-3 py-2 text-sm border border-soil-200 rounded-lg outline-none focus:ring-2 focus:ring-field-300 font-body"
              autoFocus
            />
          </div>
          <div className="max-h-60 overflow-y-auto">
            {searching && (
              <div className="px-3 py-4 text-center text-sm text-soil-400 font-body">Szukam...</div>
            )}
            {!searching && users.length === 0 && (
              <div className="px-3 py-4 text-center text-sm text-soil-400 font-body">Brak wynikow</div>
            )}
            {!searching && users.map((u) => (
              <button
                key={u.uid}
                onClick={() => handleSelect(u)}
                className="w-full px-3 py-2.5 text-left hover:bg-soil-50 transition-colors border-b border-soil-50 last:border-0"
              >
                <div className="text-sm font-medium text-soil-800 font-body">{u.display_name}</div>
                <div className="text-xs text-soil-500 font-body">{u.email}</div>
                {u.farm_memberships.length > 0 && (
                  <div className="text-xs text-soil-400 font-body mt-0.5">
                    {u.farm_memberships.map(m => m.farm_name).filter(Boolean).join(', ')}
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
