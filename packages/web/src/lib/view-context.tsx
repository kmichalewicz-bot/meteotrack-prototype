'use client';

import { createContext, useContext, useState, useMemo, useCallback, type ReactNode } from 'react';
import { useAuth } from './auth-context';
import type { UserType, StaffRole } from '@meteotrack/shared';
import type { StaffView, ViewConfig } from './views/types';
import { VIEW_CONFIGS } from './views/view-configs';

interface ViewState {
  activeView: StaffView;
  setActiveView: (view: StaffView) => void;
  availableViews: ViewConfig[];
  activeViewConfig: ViewConfig;
  canSwitchViews: boolean;
}

const ViewContext = createContext<ViewState | null>(null);

const STORAGE_KEY = 'meteotrack_staff_view';

function getDefaultView(available: ViewConfig[]): StaffView {
  if (available.length === 1) return available[0].id;
  const nonKlient = available.find(v => v.id !== 'klient');
  return nonKlient?.id ?? 'klient';
}

function getPersistedView(): StaffView | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored === 'klient' || stored === 'opiekun' || stored === 'delivery' || stored === 'admin') return stored;
  } catch { /* SSR or access denied */ }
  return null;
}

export function ViewProvider({ children }: { children: ReactNode }) {
  const { user, firebaseUser } = useAuth();

  // Derive effective role - handles legacy dev sessions where staff_role wasn't persisted
  const effectiveUserType: UserType = useMemo(() => {
    if (user?.user_type === 'staff') return 'staff';
    const email = user?.email ?? firebaseUser?.email;
    if (email?.endsWith('@getmeteotrack.com')) return 'staff';
    return user?.user_type ?? 'farmer';
  }, [user, firebaseUser]);

  const effectiveStaffRole: StaffRole | undefined = useMemo(() => {
    if (user?.staff_role) return user.staff_role;
    if (effectiveUserType === 'staff') return 'admin';
    return undefined;
  }, [user, effectiveUserType]);

  const availableViews = useMemo(() => {
    // No auth at all — show only klient
    if (!user && !firebaseUser) return VIEW_CONFIGS.filter(v => v.id === 'klient');
    // Use effectiveUserType which already handles email-based staff detection
    return VIEW_CONFIGS.filter(v => {
      if (!v.allowedUserTypes.includes(effectiveUserType)) return false;
      if (v.allowedStaffRoles.length === 0) return true;
      return !!effectiveStaffRole && v.allowedStaffRoles.includes(effectiveStaffRole);
    });
  }, [user, firebaseUser, effectiveUserType, effectiveStaffRole]);

  const [activeView, setActiveViewRaw] = useState<StaffView>(() => {
    const persisted = getPersistedView();
    if (persisted && availableViews.some(v => v.id === persisted)) return persisted;
    return getDefaultView(availableViews);
  });

  const setActiveView = useCallback((view: StaffView) => {
    setActiveViewRaw(view);
    try { sessionStorage.setItem(STORAGE_KEY, view); } catch { /* noop */ }
  }, []);

  const activeViewConfig = useMemo(
    () => availableViews.find(v => v.id === activeView) ?? availableViews[0] ?? VIEW_CONFIGS[0],
    [activeView, availableViews],
  );

  const canSwitchViews = availableViews.length > 1;

  const value: ViewState = { activeView, setActiveView, availableViews, activeViewConfig, canSwitchViews };

  return <ViewContext.Provider value={value}>{children}</ViewContext.Provider>;
}

export function useView(): ViewState {
  const ctx = useContext(ViewContext);
  if (!ctx) throw new Error('useView must be used within ViewProvider');
  return ctx;
}
