'use client';

import { useState } from 'react';
import { callRequestEmailChange, callConfirmEmailChange } from '@/lib/firebase-callable';

interface EmailChangeModalProps {
  currentEmail: string;
  onClose: () => void;
  onSuccess: (newEmail: string) => void;
}

type Step = 'input' | 'verify';

export function EmailChangeModal({ currentEmail, onClose, onSuccess }: EmailChangeModalProps) {
  const [step, setStep] = useState<Step>('input');
  const [newEmail, setNewEmail] = useState('');
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendCode = async () => {
    if (!newEmail.trim() || newEmail === currentEmail) {
      setError(newEmail === currentEmail ? 'Nowy email musi byc inny niz obecny' : 'Wpisz nowy adres email');
      return;
    }

    setError('');
    setIsLoading(true);
    try {
      await callRequestEmailChange({ new_email: newEmail.trim() });
      setStep('verify');
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setError(message.includes('unauthenticated') ? 'Sesja wygasla. Zaloguj sie ponownie.' : 'Nie udalo sie wyslac kodu. Sprobuj ponownie.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!code.trim()) {
      setError('Wpisz kod weryfikacyjny');
      return;
    }

    setError('');
    setIsLoading(true);
    try {
      const result = await callConfirmEmailChange({ new_email: newEmail.trim(), code: code.trim() });
      if (result.data.confirmed) {
        onSuccess(newEmail.trim());
      } else {
        setError('Nieprawidlowy kod weryfikacyjny');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setError(message.includes('unauthenticated') ? 'Nieprawidlowy kod weryfikacyjny' : 'Nie udalo sie potwierdzic. Sprobuj ponownie.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-card shadow-card w-full max-w-sm p-6 animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-display text-lg text-soil-900 mb-1">Zmien adres email</h3>
        <p className="text-soil-500 text-sm font-body mb-5">
          {step === 'input'
            ? 'Wyslemy kod weryfikacyjny na nowy adres email.'
            : `Wpisz kod wyslany na ${newEmail}`}
        </p>

        {step === 'input' ? (
          <div className="flex flex-col gap-3">
            <div>
              <label htmlFor="new-email" className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Nowy email</label>
              <input
                id="new-email"
                type="email"
                value={newEmail}
                onChange={(e) => { setNewEmail(e.target.value); setError(''); }}
                placeholder="nowy@email.pl"
                className="w-full min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body"
                onKeyDown={(e) => e.key === 'Enter' && handleSendCode()}
                autoFocus
              />
            </div>
            {error && <p className="text-red-600 text-sm font-body">{error}</p>}
            <div className="flex gap-2 mt-1">
              <button onClick={onClose} className="flex-1 min-h-[48px] border border-soil-300 text-soil-600 font-medium rounded-button transition-colors hover:bg-soil-50 font-body">Anuluj</button>
              <button onClick={handleSendCode} disabled={!newEmail.trim() || isLoading} className="flex-1 min-h-[48px] bg-field-700 hover:bg-field-800 text-white font-semibold rounded-button transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-body">
                {isLoading ? '...' : 'Wyslij kod'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div>
              <label htmlFor="verify-code" className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Kod weryfikacyjny</label>
              <input
                id="verify-code"
                type="text"
                value={code}
                onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                placeholder="000000"
                className="w-full min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-mono text-center text-lg tracking-widest"
                onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                autoFocus
              />
            </div>
            {error && <p className="text-red-600 text-sm font-body">{error}</p>}
            <div className="flex gap-2 mt-1">
              <button onClick={() => { setStep('input'); setCode(''); setError(''); }} className="flex-1 min-h-[48px] border border-soil-300 text-soil-600 font-medium rounded-button transition-colors hover:bg-soil-50 font-body">Wstecz</button>
              <button onClick={handleVerify} disabled={code.length < 6 || isLoading} className="flex-1 min-h-[48px] bg-field-700 hover:bg-field-800 text-white font-semibold rounded-button transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-body">
                {isLoading ? '...' : 'Potwierdz'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
