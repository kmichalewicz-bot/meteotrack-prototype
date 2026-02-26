'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { UserAuth } from '@meteotrack/shared';
import { FarmProvider } from './farm-context';

const DEV_AUTH_KEY = 'meteotrack_dev_auth';

interface DevAuthData {
  uid: string;
  email: string;
  display_name: string;
  photo_url?: string;
  user_type: string;
  staff_role?: string;
}

interface AuthState {
  user: UserAuth | null;
  firebaseUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  logout: () => Promise<void>;
  loginDevMode: (data: DevAuthData) => void;
}

const AuthContext = createContext<AuthState>({
  user: null,
  firebaseUser: null,
  isAuthenticated: false,
  isLoading: true,
  logout: async () => {},
  loginDevMode: () => {},
});

export function useAuth(): AuthState {
  return useContext(AuthContext);
}

async function fetchUserProfile(uid: string): Promise<UserAuth | null> {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (!userDoc.exists()) return null;
    return userDoc.data() as UserAuth;
  } catch {
    return null;
  }
}

function getStoredDevAuth(): DevAuthData | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = sessionStorage.getItem(DEV_AUTH_KEY);
    if (stored) return JSON.parse(stored) as DevAuthData;

    // Fallback: URL param ?dev_auth=1 (for preview tools that lose sessionStorage)
    const params = new URLSearchParams(window.location.search);
    if (params.get('dev_auth') === '1') {
      const devData: DevAuthData = {
        uid: 'dev-preview-1',
        email: 'dev@meteotrack.io',
        display_name: 'Preview User',
        user_type: 'farmer',
      };
      storeDevAuth(devData);
      return devData;
    }

    return null;
  } catch {
    return null;
  }
}

function storeDevAuth(data: DevAuthData): void {
  try {
    sessionStorage.setItem(DEV_AUTH_KEY, JSON.stringify(data));
  } catch { /* ignore */ }
}

function clearDevAuth(): void {
  try {
    sessionStorage.removeItem(DEV_AUTH_KEY);
  } catch { /* ignore */ }
}

function devAuthToUser(data: DevAuthData): UserAuth {
  return {
    uid: data.uid,
    email: data.email,
    display_name: data.display_name,
    user_type: data.user_type as UserAuth['user_type'],
    staff_role: data.staff_role as UserAuth['staff_role'],
  } as UserAuth;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [devAuth, setDevAuth] = useState<DevAuthData | null>(null);
  const [user, setUser] = useState<UserAuth | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore devAuth from sessionStorage after mount (avoids SSR hydration mismatch)
  useEffect(() => {
    const stored = getStoredDevAuth();
    if (stored) {
      setDevAuth(stored);
      setUser(devAuthToUser(stored));
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    // Safety timeout — if Firebase SDK never fires its callback (offline,
    // blocked, etc.), force isLoading to false after 3 seconds so the
    // app doesn't show spinner forever.
    const safetyTimer = setTimeout(() => {
      if (!cancelled) setIsLoading(false);
    }, 3000);

    // onAuthStateChanged fires immediately with null when the SDK hasn't
    // finished restoring the session from IndexedDB. We use a two-phase
    // approach: the first callback is the "initial" state (possibly null
    // even if a session exists). We give IndexedDB a grace period before
    // treating null as "really not authenticated".
    let isFirstCallback = true;

    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        if (cancelled) return;
        clearTimeout(safetyTimer);

        if (fbUser) {
          // User found — trust it immediately
          setFirebaseUser(fbUser);
          const profile = await fetchUserProfile(fbUser.uid);
          if (!cancelled) {
            setUser(profile);
            setIsLoading(false);
          }
          isFirstCallback = false;
        } else if (isFirstCallback) {
          // First callback with null — session may still be restoring.
          // Wait briefly for IndexedDB to finish, then re-check.
          isFirstCallback = false;
          await new Promise((r) => setTimeout(r, 500));
          // If onAuthStateChanged hasn't fired again with a user by now,
          // the user is genuinely not logged in.
          if (cancelled) return;
          // Re-read current user synchronously (auth may have updated)
          const currentUser = auth.currentUser;
          if (currentUser) {
            setFirebaseUser(currentUser);
            const profile = await fetchUserProfile(currentUser.uid);
            if (!cancelled) setUser(profile);
          } else if (!devAuth) {
            setUser(null);
          }
          if (!cancelled) setIsLoading(false);
        } else {
          // Subsequent null — user signed out
          if (!devAuth) setUser(null);
          setFirebaseUser(null);
          setIsLoading(false);
        }
      });
    } catch {
      // Firebase Auth may fail to initialize (e.g. invalid API key in dev/test).
      // Fall through — devAuth from sessionStorage is still valid.
      if (!cancelled) setIsLoading(false);
    }

    return () => {
      cancelled = true;
      clearTimeout(safetyTimer);
      unsubscribe?.();
    };
  }, [devAuth]);

  const loginDevMode = useCallback((data: DevAuthData) => {
    storeDevAuth(data);
    setDevAuth(data);
    setUser(devAuthToUser(data));
    setIsLoading(false);
  }, []);

  const logout = async () => {
    clearDevAuth();
    setDevAuth(null);
    try { await signOut(auth); } catch { /* ignore if not firebase-authed */ }
    setUser(null);
    setFirebaseUser(null);
    window.location.href = '/login';
  };

  const isAuthenticated = !!firebaseUser || !!devAuth;

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        isAuthenticated,
        isLoading,
        logout,
        loginDevMode,
      }}
    >
      <FarmProvider>
        {children}
      </FarmProvider>
    </AuthContext.Provider>
  );
}
