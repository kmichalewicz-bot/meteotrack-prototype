'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from './auth-context';
import type { FarmMembership } from '@meteotrack/shared';
import type { FarmPermission, FarmRole } from '@meteotrack/shared';
import { getFarmPermissions } from '@meteotrack/shared';
import { setFarmAccountId } from './firebase-callable';

const STORAGE_KEY = 'meteotrack_active_farm';

interface FarmContextState {
  /** Currently selected farm (null if user has no farms). */
  activeFarm: FarmMembership | null;
  /** All active farm memberships for the current user. */
  farms: FarmMembership[];
  /** Switch to a different farm by ID. */
  switchFarm: (farmId: string) => void;
  /** Current user's role on the active farm. */
  farmRole: FarmRole | null;
  /** All permissions on the active farm. */
  farmPermissions: readonly FarmPermission[];
}

const FarmContext = createContext<FarmContextState>({
  activeFarm: null,
  farms: [],
  switchFarm: () => {},
  farmRole: null,
  farmPermissions: [],
});

export function useFarmContext(): FarmContextState {
  return useContext(FarmContext);
}

function getStoredFarmId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function storeFarmId(farmId: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, farmId);
  } catch { /* ignore */ }
}

export function FarmProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [activeFarmId, setActiveFarmId] = useState<string | null>(null);

  // Get all active memberships
  const farms = useMemo<FarmMembership[]>(() => {
    if (!user?.farm_memberships) return [];
    return user.farm_memberships.filter((m) => m.is_active);
  }, [user?.farm_memberships]);

  // Restore persisted farm or default to first farm
  useEffect(() => {
    if (farms.length === 0) {
      setActiveFarmId(null);
      return;
    }

    const stored = getStoredFarmId();
    if (stored && farms.some((f) => f.farm_id === stored)) {
      setActiveFarmId(stored);
    } else {
      setActiveFarmId(farms[0].farm_id);
      storeFarmId(farms[0].farm_id);
    }
  }, [farms]);

  const activeFarm = useMemo(
    () => farms.find((f) => f.farm_id === activeFarmId) ?? null,
    [farms, activeFarmId],
  );

  // Sync cross-account farm context for API calls
  useEffect(() => {
    if (activeFarm?.account_id && user?.uid && activeFarm.account_id !== user.uid) {
      setFarmAccountId(activeFarm.account_id);
    } else {
      setFarmAccountId(null);
    }
    return () => setFarmAccountId(null);
  }, [activeFarm?.account_id, user?.uid]);

  const farmRole = (activeFarm?.role as FarmRole) ?? null;

  const farmPermissions = useMemo<readonly FarmPermission[]>(
    () => (farmRole ? getFarmPermissions(farmRole) : []),
    [farmRole],
  );

  const switchFarm = useCallback(
    (farmId: string) => {
      const membership = farms.find((f) => f.farm_id === farmId);
      if (membership) {
        setActiveFarmId(farmId);
        storeFarmId(farmId);
      }
    },
    [farms],
  );

  const value = useMemo<FarmContextState>(
    () => ({
      activeFarm,
      farms,
      switchFarm,
      farmRole,
      farmPermissions,
    }),
    [activeFarm, farms, switchFarm, farmRole, farmPermissions],
  );

  return <FarmContext.Provider value={value}>{children}</FarmContext.Provider>;
}
