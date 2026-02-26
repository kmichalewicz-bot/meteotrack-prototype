'use client';

import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import { callGetClientAccountForStaff, setImpersonatedAccountId, type UserSummary } from './firebase-callable';
import { useAuth } from './auth-context';

interface ImpersonatedAccount {
  user: UserSummary;
  farms: Array<Record<string, unknown>>;
  fields: Array<Record<string, unknown>>;
}

interface ImpersonationState {
  isImpersonating: boolean;
  impersonatedAccount: ImpersonatedAccount | null;
  isReadOnly: boolean;
  isLoading: boolean;
  startImpersonation: (clientUid: string) => Promise<void>;
  stopImpersonation: () => void;
}

const ImpersonationContext = createContext<ImpersonationState | null>(null);

const STORAGE_KEY = 'meteotrack_impersonated_client';

function getPersistedClientUid(): string | null {
  if (typeof window === 'undefined') return null;
  try { return sessionStorage.getItem(STORAGE_KEY); } catch { return null; }
}

export function ImpersonationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [account, setAccount] = useState<ImpersonatedAccount | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isStaff = user?.user_type === 'staff';
  const isImpersonating = isStaff && account !== null;

  const startImpersonation = useCallback(async (clientUid: string) => {
    if (!isStaff) return;
    setIsLoading(true);
    try {
      const result = await callGetClientAccountForStaff({ clientUid });
      setAccount(result.data);
      setImpersonatedAccountId(result.data.user.uid);
      try { sessionStorage.setItem(STORAGE_KEY, clientUid); } catch { /* noop */ }
    } catch (err) {
      console.error('Impersonation failed:', err);
      setAccount(null);
      try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
    } finally {
      setIsLoading(false);
    }
  }, [isStaff]);

  const stopImpersonation = useCallback(() => {
    setAccount(null);
    setImpersonatedAccountId(null);
    try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
  }, []);

  // Restore persisted impersonation on mount
  const didRestore = useRef(false);
  useEffect(() => {
    if (didRestore.current || !isStaff) return;
    const persisted = getPersistedClientUid();
    if (persisted) {
      didRestore.current = true;
      startImpersonation(persisted);
    }
  }, [isStaff, startImpersonation]);

  const value: ImpersonationState = {
    isImpersonating,
    impersonatedAccount: account,
    isReadOnly: isImpersonating,
    isLoading,
    startImpersonation,
    stopImpersonation,
  };

  return <ImpersonationContext.Provider value={value}>{children}</ImpersonationContext.Provider>;
}

export function useImpersonation(): ImpersonationState {
  const ctx = useContext(ImpersonationContext);
  if (!ctx) throw new Error('useImpersonation must be used within ImpersonationProvider');
  return ctx;
}
