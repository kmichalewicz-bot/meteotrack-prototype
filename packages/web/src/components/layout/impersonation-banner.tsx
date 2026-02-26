'use client';

import { useImpersonation } from '@/lib/impersonation-context';

export function ImpersonationBanner() {
  const { isImpersonating, impersonatedAccount, stopImpersonation } = useImpersonation();

  if (!isImpersonating || !impersonatedAccount) return null;

  const { user } = impersonatedAccount;
  const farmNames = user.farm_memberships.map(m => m.farm_name).filter(Boolean).join(', ');

  return (
    <div className="bg-amber-500 text-white px-4 py-2 flex items-center justify-between text-sm font-body sticky top-0 z-50">
      <div className="flex items-center gap-2">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1L1 9H7V15L15 7H9V1Z" fill="currentColor" /></svg>
        <span>
          Podglad konta: <strong>{user.display_name}</strong>
          {farmNames && <span className="ml-1 opacity-80">({farmNames})</span>}
        </span>
      </div>
      <button
        onClick={stopImpersonation}
        className="px-3 py-1 bg-amber-600 hover:bg-amber-700 rounded text-xs font-medium transition-colors"
      >
        Wroc do swojego konta
      </button>
    </div>
  );
}
