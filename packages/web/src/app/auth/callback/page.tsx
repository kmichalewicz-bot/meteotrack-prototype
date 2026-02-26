'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInWithCustomToken } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth-context';
import { Suspense } from 'react';

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginDevMode, isAuthenticated } = useAuth();
  const [error, setError] = useState('');
  const [pendingRedirect, setPendingRedirect] = useState<string | null>(null);
  const processed = useRef(false);

  // Navigate only after auth state is confirmed
  useEffect(() => {
    if (pendingRedirect && isAuthenticated) {
      router.replace(pendingRedirect);
      return;
    }
    // Safety timeout: show error instead of blank page
    if (pendingRedirect && !isAuthenticated) {
      const timeout = setTimeout(() => {
        setError('Logowanie trwa zbyt dlugo. Sprobuj ponownie.');
      }, 10_000);
      return () => clearTimeout(timeout);
    }
  }, [pendingRedirect, isAuthenticated, router]);

  useEffect(() => {
    // Already processed auth — don't re-run (prevents error flash on re-render)
    if (processed.current) return;

    const token = searchParams.get('token');
    const workosId = searchParams.get('workos_id');
    const isNew = searchParams.get('new') === '1';

    // Dev mode: WorkOS user info passed directly (no Firebase custom token)
    if (workosId) {
      processed.current = true;
      const email = searchParams.get('email') || '';
      const name = searchParams.get('name') || email;
      const photo = searchParams.get('photo') || undefined;

      // Clear params from URL
      window.history.replaceState({}, '', '/auth/callback');

      // Staff detection: @getmeteotrack.com emails are staff users
      const isStaffEmail = email.endsWith('@getmeteotrack.com');

      // Store dev auth — state updates are batched by React
      loginDevMode({
        uid: workosId,
        email,
        display_name: name,
        photo_url: photo,
        user_type: isStaffEmail ? 'staff' : 'farmer',
        staff_role: isStaffEmail ? 'admin' : undefined,
      });

      // New users -> role selection first; existing users -> dashboard
      setPendingRedirect(isNew ? '/register/kim-jestes' : '/dashboard');
      return;
    }

    // Production mode: Firebase custom token
    if (!token) {
      // Don't show error if auth was already handled (e.g. params already consumed)
      if (pendingRedirect) return;
      setError('Brak tokenu autoryzacji');
      return;
    }

    processed.current = true;

    // Clear token from URL immediately
    window.history.replaceState({}, '', '/auth/callback');

    async function authenticate(firebaseToken: string, isNewUser: boolean) {
      try {
        const credential = await signInWithCustomToken(auth, firebaseToken);
        const uid = credential.user.uid;

        if (isNewUser) {
          router.replace('/register/kim-jestes');
          return;
        }

        // Check if user has completed onboarding
        const userDoc = await getDoc(doc(db, 'users', uid));
        if (userDoc.exists()) {
          router.replace('/dashboard');
        } else {
          router.replace('/register/kim-jestes');
        }
      } catch (err) {
        console.error('Authentication failed:', err);
        setError('Nie udalo sie zalogowac. Sprobuj ponownie.');
      }
    }

    authenticate(token, isNew);
  }, [searchParams, router, loginDevMode, pendingRedirect]);

  if (error) {
    return (
      <div className="min-h-screen bg-soil-50 flex flex-col items-center justify-center px-4">
        <div className="w-full max-w-md text-center">
          <p className="text-red-600 text-lg font-semibold mb-4 font-body">{error}</p>
          <a
            href="/login"
            className="text-field-700 hover:text-field-800 underline underline-offset-2 font-body"
          >
            Wroc do logowania
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-soil-50 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-md text-center animate-fade-in-up">
        <div className="w-12 h-12 mx-auto mb-4 border-2 border-field-700 border-t-transparent rounded-full animate-spin" />
        <h2 className="text-xl font-semibold text-soil-800 font-display">Logowanie...</h2>
        <p className="text-soil-400 text-sm mt-2 font-body">Trwa weryfikacja konta</p>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-soil-50 flex items-center justify-center">
          <p className="text-soil-400 font-body">Ladowanie...</p>
        </div>
      }
    >
      <CallbackContent />
    </Suspense>
  );
}
