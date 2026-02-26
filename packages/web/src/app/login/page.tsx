'use client';

import { useState, useRef, useEffect } from 'react';
import { signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { auth } from '@/lib/firebase';
import { callSendAuthCode, callVerifyAuthCode } from '@/lib/firebase-callable';
import { Logo } from '@/components/auth/logo';
import { AuthBackground } from '@/components/auth/auth-background';

const INVITE_STORAGE_KEY = 'meteotrack_pending_invite';

/**
 * Wait until Firebase Auth confirms the user is signed in.
 * This ensures the session is persisted to IndexedDB before navigation,
 * preventing auth guards on the target page from seeing null user.
 */
function waitForAuthReady(): Promise<void> {
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        unsubscribe();
        resolve();
      }
    });
    // Safety timeout — don't block forever
    setTimeout(() => { unsubscribe(); resolve(); }, 5000);
  });
}

type Step = 'email' | 'code' | 'authenticating';

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function LoginContent() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const codeInputRef = useRef<HTMLInputElement>(null);
  const searchParams = useSearchParams();

  // Persist invitation params from URL to sessionStorage
  useEffect(() => {
    const invite = searchParams.get('invite');
    const farm = searchParams.get('farm');
    const account = searchParams.get('account');
    if (invite && farm && account) {
      try {
        sessionStorage.setItem(INVITE_STORAGE_KEY, JSON.stringify({ invite, farm, account }));
      } catch { /* noop */ }
    }
  }, [searchParams]);

  useEffect(() => {
    if (step === 'code' && codeInputRef.current) codeInputRef.current.focus();
  }, [step]);

  const handleSendCode = async () => {
    const trimmed = email.trim();
    if (!trimmed) return;
    if (!isValidEmail(trimmed)) { setError('Podaj prawidlowy adres email'); return; }
    setError(''); setIsLoading(true);
    try {
      await callSendAuthCode({ email: trimmed });
      setStep('code');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setError(msg.includes('invalid-argument') ? 'Podaj prawidlowy adres email' : 'Nie udalo sie wyslac kodu. Sprobuj ponownie.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (code.length !== 6) return;
    setError(''); setIsLoading(true); setStep('authenticating');
    try {
      const result = await callVerifyAuthCode({ email: email.trim(), code });
      const { token, is_new_user } = result.data;

      // Sign in with Firebase custom token and wait for persistence
      await signInWithCustomToken(auth, token);
      await waitForAuthReady();

      // Check for pending invitation — skip onboarding, go to phone verify
      let pendingInvite: { invite: string; farm: string; account: string } | null = null;
      try {
        const raw = sessionStorage.getItem(INVITE_STORAGE_KEY);
        if (raw) pendingInvite = JSON.parse(raw);
      } catch { /* noop */ }

      if (pendingInvite) {
        // Invited user: skip role selection / farm creation — only phone verify
        window.location.href = '/register/verify-phone?role=invited';
        return;
      }

      // Use window.location for static export — ensures full page load
      if (is_new_user) {
        window.location.href = '/register/kim-jestes';
      } else {
        window.location.href = '/dashboard';
      }
    } catch (err) {
      setStep('code');
      const msg = err instanceof Error ? err.message : '';
      setError(msg.includes('unauthenticated') ? 'Nieprawidlowy lub wygasly kod. Sprobuj ponownie.' : 'Blad weryfikacji. Sprobuj ponownie.');
      setCode('');
      setIsLoading(false);
    }
  };

  const handleResend = () => {
    setStep('email');
    setCode('');
    setError('');
  };

  // Authenticating spinner
  if (step === 'authenticating') {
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

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-2/5 relative items-center justify-center">
        <AuthBackground />
        <div className="relative z-10 p-12 text-center">
          <h2 className="font-display text-4xl text-soil-900 leading-tight mb-4">Poznaj swoja glebe.<br />Podejmuj lepsze decyzje.</h2>
          <p className="text-soil-500 text-lg font-body max-w-sm mx-auto">Darmowe konto do 50 ha. Doradztwo glebowe oparte na danych z badan i satelity.</p>
        </div>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center px-6 bg-soil-50">
        <div className="w-full max-w-md flex flex-col items-center gap-8 animate-fade-in-up">
          <Logo size="lg" />
          <div className="text-center lg:hidden">
            <h2 className="font-display text-2xl text-soil-900 leading-tight">Inteligentne rolnictwo<br />zaczyna sie tutaj</h2>
          </div>

          {step === 'email' ? (
            <div className="w-full flex flex-col gap-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Email</label>
                <input id="email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); if (error) setError(''); }}
                  placeholder="jan@gospodarstwo.pl"
                  className="w-full min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body"
                  onKeyDown={(e) => e.key === 'Enter' && handleSendCode()} />
                {error && <p className="text-red-600 text-sm mt-1.5 font-body">{error}</p>}
              </div>
              <button onClick={handleSendCode} disabled={isLoading || !email.trim()}
                className="w-full min-h-[48px] bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold rounded-button transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-body">
                {isLoading ? 'Wysylanie...' : 'Kontynuuj'}
              </button>
              <p className="text-soil-400 text-xs text-center font-body">Wyslemy Ci jednorazowy kod na email — bez hasla</p>
              <p className="text-soil-400 text-xs text-center mt-2 font-body">Darmowe konto do 50 ha. Bez karty kredytowej.</p>
            </div>
          ) : (
            <div className="w-full flex flex-col gap-4">
              <div className="text-center">
                <h2 className="font-display text-2xl text-soil-900 mb-2">Sprawdz skrzynke</h2>
                <p className="text-soil-500 text-sm font-body">Wyslalismy 6-cyfrowy kod na<br /><span className="font-medium text-soil-700">{email}</span></p>
              </div>
              <div>
                <label htmlFor="code" className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Jednorazowy kod</label>
                <input ref={codeInputRef} id="code" type="text" inputMode="numeric" value={code}
                  onChange={(e) => { const val = e.target.value.replace(/\D/g, '').slice(0, 6); setCode(val); if (error) setError(''); if (val.length === 6) setTimeout(() => handleVerifyCode(), 100); }}
                  placeholder="_ _ _ _ _ _"
                  className="w-full min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 text-center text-2xl tracking-[0.5em] font-mono placeholder:text-soil-400 placeholder:tracking-[0.3em] placeholder:text-lg focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all"
                  maxLength={6} onKeyDown={(e) => e.key === 'Enter' && handleVerifyCode()} />
                {error && <p className="text-red-600 text-sm mt-1.5 text-center font-body">{error}</p>}
              </div>
              <button onClick={handleVerifyCode} disabled={isLoading || code.length !== 6}
                className="w-full min-h-[48px] bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold rounded-button transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-body">
                {isLoading ? 'Weryfikacja...' : 'Zaloguj sie'}
              </button>
              <div className="flex items-center justify-center gap-4">
                <button onClick={handleResend} className="text-soil-400 hover:text-soil-500 text-sm underline underline-offset-2 font-body">Zmien email</button>
                <span className="text-soil-300">|</span>
                <button onClick={handleSendCode} disabled={isLoading} className="text-field-700 hover:text-field-800 text-sm underline underline-offset-2 disabled:opacity-50 font-body">Wyslij ponownie</button>
              </div>
              <p className="text-soil-400 text-xs text-center font-body">Kod wygasa po 10 minutach</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-soil-50 flex items-center justify-center">
        <p className="text-soil-400 font-body">Ladowanie...</p>
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
