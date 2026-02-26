'use client';

import { useState } from 'react';
import { callRequestPhoneChange, callConfirmPhoneChange } from '@/lib/firebase-callable';

interface PhoneChangeModalProps {
  currentPhone?: string;
  onClose: () => void;
  onSuccess: (newPhone: string) => void;
}

type Step = 'input' | 'verify';

export function PhoneChangeModal({ currentPhone, onClose, onSuccess }: PhoneChangeModalProps) {
  const [step, setStep] = useState<Step>('input');
  const [phone, setPhone] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const formatPhoneForApi = (raw: string): string => {
    const digits = raw.replace(/\D/g, '');
    if (digits.startsWith('48') && digits.length === 11) return `+${digits}`;
    if (digits.length === 9) return `+48${digits}`;
    if (raw.startsWith('+')) return raw.replace(/\s/g, '');
    return `+48${digits}`;
  };

  const handleSendCode = async () => {
    const formatted = formatPhoneForApi(phone);
    if (formatted.length < 10) {
      setError('Wpisz poprawny numer telefonu');
      return;
    }

    setError('');
    setIsLoading(true);
    try {
      const result = await callRequestPhoneChange({ phone_number: formatted });
      setChallengeId(result.data.challenge_id);
      setStep('verify');
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setError(message.includes('unauthenticated') ? 'Sesja wygasla. Zaloguj sie ponownie.' : 'Nie udalo sie wyslac SMS. Sprobuj ponownie.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!code.trim()) {
      setError('Wpisz kod z SMS');
      return;
    }

    setError('');
    setIsLoading(true);
    try {
      const result = await callConfirmPhoneChange({ challenge_id: challengeId, code: code.trim() });
      if (result.data.success) {
        onSuccess(formatPhoneForApi(phone));
      } else {
        setError('Nieprawidlowy kod SMS');
      }
    } catch {
      setError('Nie udalo sie potwierdzic. Sprobuj ponownie.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-card shadow-card w-full max-w-sm p-6 animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-display text-lg text-soil-900 mb-1">Zmien numer telefonu</h3>
        <p className="text-soil-500 text-sm font-body mb-5">
          {step === 'input'
            ? 'Wyslemy kod SMS na nowy numer telefonu.'
            : 'Wpisz kod SMS, ktory otrzymales.'}
        </p>

        {step === 'input' ? (
          <div className="flex flex-col gap-3">
            <div>
              <label htmlFor="new-phone" className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Nowy numer</label>
              <input
                id="new-phone"
                type="tel"
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setError(''); }}
                placeholder="600 123 456"
                className="w-full min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body"
                onKeyDown={(e) => e.key === 'Enter' && handleSendCode()}
                autoFocus
              />
            </div>
            {currentPhone && <p className="text-soil-400 text-xs font-body">Obecny: {currentPhone}</p>}
            {error && <p className="text-red-600 text-sm font-body">{error}</p>}
            <div className="flex gap-2 mt-1">
              <button onClick={onClose} className="flex-1 min-h-[48px] border border-soil-300 text-soil-600 font-medium rounded-button transition-colors hover:bg-soil-50 font-body">Anuluj</button>
              <button onClick={handleSendCode} disabled={!phone.trim() || isLoading} className="flex-1 min-h-[48px] bg-field-700 hover:bg-field-800 text-white font-semibold rounded-button transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-body">
                {isLoading ? '...' : 'Wyslij SMS'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div>
              <label htmlFor="sms-code" className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Kod z SMS</label>
              <input
                id="sms-code"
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
