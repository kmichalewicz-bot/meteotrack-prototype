'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useAuth } from '@/lib/auth-context';
import { callSendPhoneVerification, callConfirmPhoneVerification, callAcceptFarmInvitation } from '@/lib/firebase-callable';
import { auth } from '@/lib/firebase';
import { Logo } from '@/components/auth/logo';

type Step = 'phone' | 'code';

const DEV_BYPASS_CODE = '000000';
const INVITE_STORAGE_KEY = 'meteotrack_pending_invite';

function VerifyPhoneContent() {
  const router = useRouter(); const searchParams = useSearchParams();
  const { isAuthenticated, isLoading: authLoading, firebaseUser } = useAuth();
  const isDevMode = isAuthenticated && !firebaseUser;
  const role = searchParams.get('role') || 'rolnik';
  const isFarmer = role === 'rolnik';
  const isInvited = role === 'invited';
  const [step, setStep] = useState<Step>('phone'); const [phone, setPhone] = useState('');
  const [code, setCode] = useState(''); const [challengeId, setChallengeId] = useState('');
  const [isLoading, setIsLoading] = useState(false); const [error, setError] = useState('');
  const codeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!authLoading && !isAuthenticated) router.replace('/login'); }, [authLoading, isAuthenticated, router]);
  useEffect(() => { if (step === 'code' && codeInputRef.current) codeInputRef.current.focus(); }, [step]);

  const handleSendCode = async () => {
    if (phone.length < 9) return; setIsLoading(true); setError('');
    if (isDevMode) {
      setChallengeId('dev-bypass'); setStep('code'); setIsLoading(false); return;
    }
    try { const result = await callSendPhoneVerification({ phone_number: `+48${phone}` }); setChallengeId(result.data.challenge_id); setStep('code'); }
    catch (err) { const msg = err instanceof Error ? err.message : ''; setError(msg.includes('unauthenticated') ? 'Sesja wygasla. Zaloguj sie ponownie.' : 'Nie udalo sie wyslac kodu SMS. Sprobuj ponownie.'); }
    finally { setIsLoading(false); }
  };

  const acceptInviteAndRedirect = async () => {
    try {
      const raw = sessionStorage.getItem(INVITE_STORAGE_KEY);
      if (raw) {
        const invite = JSON.parse(raw) as { invite: string; farm: string; account: string };
        await callAcceptFarmInvitation({ invitation_id: invite.invite, farm_id: invite.farm, account_id: invite.account });
        sessionStorage.removeItem(INVITE_STORAGE_KEY);
        // Force token refresh to pick up new team_accounts custom claim
        try { await auth.currentUser?.getIdToken(true); } catch { /* noop */ }
      }
    } catch { /* invitation accept failed — user can retry from dashboard */ }
    window.location.href = '/dashboard';
  };

  const handleConfirmCode = async () => {
    if (code.length !== 6 || !challengeId) return; setIsLoading(true); setError('');
    if (isDevMode && code === DEV_BYPASS_CODE) {
      if (isInvited) { await acceptInviteAndRedirect(); return; }
      router.push('/onboarding/welcome'); return;
    }
    try {
      await callConfirmPhoneVerification({ challenge_id: challengeId, code });
      if (isInvited) { await acceptInviteAndRedirect(); return; }
      router.push('/onboarding/welcome');
    }
    catch { setError('Nieprawidlowy kod. Sprawdz SMS i sprobuj ponownie.'); setCode(''); }
    finally { setIsLoading(false); }
  };

  const handleResend = () => { setStep('phone'); setCode(''); setChallengeId(''); setError(''); };
  const handleSkip = () => {
    if (isInvited) { acceptInviteAndRedirect(); return; }
    router.push('/onboarding/welcome');
  };

  if (authLoading || !isAuthenticated) return <div className="min-h-screen bg-soil-50 flex items-center justify-center"><p className="text-soil-400 font-body">Ladowanie...</p></div>;

  return (
    <div className="min-h-screen bg-soil-50 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-md flex flex-col items-center gap-8 animate-fade-in-up">
        <Logo size="sm" showTagline={false} />
        <div className="text-center">
          {step === 'phone' ? (isInvited ? (
            <><h1 className="font-display text-2xl text-soil-900">Witaj w zespole!</h1><p className="text-soil-500 text-sm mt-2 font-body">Potwierdz numer telefonu, zeby dolaczyc do gospodarstwa</p></>
          ) : isFarmer ? (
            <><h1 className="font-display text-2xl text-soil-900">Rolnik to Rolnik ;)</h1><p className="text-soil-500 text-sm mt-2 font-body">Podaj numer telefonu, zeby otrzymywac alerty pogodowe i powiadomienia o uprawach</p></>
          ) : (
            <><h1 className="font-display text-2xl text-soil-900">Potwierdz swoj numer telefonu</h1><p className="text-soil-500 text-sm mt-2 font-body">Wyslemy Ci kod weryfikacyjny przez SMS</p></>
          )) : (
            <><h1 className="font-display text-2xl text-soil-900">Wpisz kod z SMS</h1><p className="text-soil-500 text-sm mt-2 font-body">{isDevMode ? 'Dev mode — wpisz 000000' : `Wyslalismy kod na +48 ***${phone.slice(-3)}`}</p></>
          )}
        </div>
        {error && <p className="text-red-600 text-sm text-center font-body">{error}</p>}
        {step === 'phone' ? (
          <div className="w-full flex flex-col gap-4">
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Numer telefonu</label>
              <div className="flex gap-2">
                <div className="min-h-[48px] px-4 py-3 rounded-input border border-soil-200 bg-soil-100 text-soil-500 font-medium flex items-center font-body">+48</div>
                <input id="phone" type="tel" value={phone} onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 9)); if (error) setError(''); }} placeholder="600 123 456"
                  className="flex-1 min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body"
                  onKeyDown={(e) => e.key === 'Enter' && handleSendCode()} />
              </div>
            </div>
            <button onClick={handleSendCode} disabled={isLoading || phone.length < 9}
              className="w-full min-h-[48px] bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold rounded-button transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-body">
              {isLoading ? 'Wysylanie...' : 'Wyslij kod SMS'}
            </button>
            {(isFarmer || isInvited) && <div className="text-center"><button onClick={handleSkip} className="text-soil-400 hover:text-soil-500 text-sm underline underline-offset-2 font-body">Pomin ten krok</button></div>}
          </div>
        ) : (
          <div className="w-full flex flex-col gap-4">
            <div>
              <label htmlFor="code" className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Jednorazowy kod (6 cyfr)</label>
              <input ref={codeInputRef} id="code" type="text" inputMode="numeric" value={code}
                onChange={(e) => { const val = e.target.value.replace(/\D/g, '').slice(0, 6); setCode(val); if (error) setError(''); if (val.length === 6) setTimeout(() => handleConfirmCode(), 100); }}
                placeholder="_ _ _ _ _ _"
                className="w-full min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 text-center text-2xl tracking-[0.5em] font-mono placeholder:text-soil-400 placeholder:tracking-[0.3em] placeholder:text-lg focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all"
                maxLength={6} />
            </div>
            <button onClick={handleConfirmCode} disabled={isLoading || code.length !== 6}
              className="w-full min-h-[48px] bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold rounded-button transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-body">
              {isLoading ? 'Weryfikacja...' : 'Potwierdz'}
            </button>
            <div className="text-center"><button onClick={handleResend} className="text-soil-400 hover:text-soil-500 text-sm underline underline-offset-2 font-body">Wyslij ponownie</button></div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyPhonePage() {
  return <Suspense fallback={<div className="min-h-screen bg-soil-50 flex items-center justify-center"><p className="text-soil-400 font-body">Ladowanie...</p></div>}><VerifyPhoneContent /></Suspense>;
}
