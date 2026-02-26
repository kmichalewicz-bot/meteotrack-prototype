'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useAuth } from '@/lib/auth-context';
import { callLookupNip } from '@/lib/firebase-callable';
import { Logo } from '@/components/auth/logo';

interface GusResult { name: string; address: string; nip: string; }

const cooperationOptions = [
  { id: 'sprzedaz', label: 'Sprzedaz srodkow ochrony roslin' },
  { id: 'nawozy', label: 'Sprzedaz nawozow' },
  { id: 'maszyny', label: 'Sprzedaz / wynajem maszyn' },
  { id: 'uslugi', label: 'Uslugi agronomiczne' },
  { id: 'ubezpieczenia', label: 'Ubezpieczenia upraw' },
  { id: 'skup', label: 'Skup plonow' },
];

function CompanyContent() {
  const router = useRouter(); const searchParams = useSearchParams();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const role = searchParams.get('role') || 'firma'; const isPartner = role === 'partner';
  const [nip, setNip] = useState(''); const [gusResult, setGusResult] = useState<GusResult | null>(null);
  const [isLooking, setIsLooking] = useState(false); const [selectedCooperation, setSelectedCooperation] = useState<string[]>([]);
  const [nipError, setNipError] = useState('');

  useEffect(() => { if (!authLoading && !isAuthenticated) router.replace('/login'); }, [authLoading, isAuthenticated, router]);

  const validateNip = (value: string): boolean => {
    const digits = value.replace(/\D/g, '');
    if (digits.length !== 10) return false;
    const weights = [6, 5, 7, 2, 3, 4, 5, 6, 7];
    const sum = weights.reduce((acc, w, i) => acc + w * parseInt(digits[i], 10), 0);
    return sum % 11 === parseInt(digits[9], 10);
  };

  const handleNipLookup = async () => {
    const digits = nip.replace(/\D/g, '');
    if (!validateNip(digits)) { setNipError('Nieprawidlowy numer NIP'); setGusResult(null); return; }
    setNipError(''); setIsLooking(true);
    try {
      const result = await callLookupNip({ nip: digits });
      if (result.data.valid && result.data.company_data) setGusResult({ name: result.data.company_data.nazwa, address: result.data.company_data.adres, nip: digits });
      else { setNipError(result.data.error || 'Nie znaleziono firmy'); setGusResult(null); }
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setNipError(message.includes('unauthenticated') ? 'Sesja wygasla. Zaloguj sie ponownie.' : 'Nie udalo sie sprawdzic NIP. Sprobuj ponownie.');
      setGusResult(null);
    } finally { setIsLooking(false); }
  };

  const toggleCooperation = (id: string) => setSelectedCooperation((prev) => prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]);
  const handleContinue = () => router.push(`/register/verify-phone?role=${role}`);
  const handleNoCompany = () => router.push(`/register/verify-phone?role=${role}`);

  if (authLoading || !isAuthenticated) return <div className="min-h-screen bg-soil-50 flex items-center justify-center"><p className="text-soil-400 font-body">Ladowanie...</p></div>;

  return (
    <div className="min-h-screen bg-soil-50 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-md flex flex-col items-center gap-8 animate-fade-in-up">
        <Logo size="sm" showTagline={false} />
        <div className="text-center">
          <h1 className="font-display text-2xl text-soil-900">{isPartner ? 'Dane partnera' : 'Dane firmy'}</h1>
          <p className="text-soil-500 text-sm mt-2 font-body">Podaj NIP, a my znajdziemy dane w rejestrze GUS</p>
        </div>
        <div className="w-full flex flex-col gap-4">
          <div>
            <label htmlFor="nip" className="block text-sm font-medium text-soil-600 mb-1.5 font-body">NIP</label>
            <div className="flex gap-2">
              <input id="nip" type="text" value={nip} onChange={(e) => { setNip(e.target.value.replace(/\D/g, '').slice(0, 10)); setNipError(''); }} placeholder="1234567890"
                className="flex-1 min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body"
                onKeyDown={(e) => e.key === 'Enter' && handleNipLookup()} />
              <button onClick={handleNipLookup} disabled={nip.replace(/\D/g, '').length !== 10 || isLooking}
                className="min-h-[48px] px-6 bg-soil-700 hover:bg-soil-800 text-white font-medium rounded-button transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-body">
                {isLooking ? '...' : 'Sprawdz'}
              </button>
            </div>
            {nipError && <p className="text-red-600 text-sm mt-1 font-body">{nipError}</p>}
          </div>
          {gusResult && (
            <div className="w-full p-4 rounded-card border border-field-200 bg-field-50">
              <p className="font-semibold text-soil-900 font-body">{gusResult.name}</p>
              <p className="text-soil-500 text-sm mt-1 font-body">{gusResult.address}</p>
              <p className="text-soil-400 text-xs mt-1 font-mono">NIP: {gusResult.nip}</p>
            </div>
          )}
          {isPartner && gusResult && (
            <div className="w-full">
              <p className="text-sm font-medium text-soil-600 mb-3 font-body">Rodzaj wspolpracy</p>
              <div className="flex flex-col gap-2">
                {cooperationOptions.map((option) => {
                  const isChecked = selectedCooperation.includes(option.id);
                  return (
                    <label key={option.id} className={`flex items-center gap-3 p-3 rounded-card border cursor-pointer transition-all ${isChecked ? 'border-field-600 bg-field-50' : 'border-soil-200 bg-white hover:border-soil-300'}`}>
                      <input type="checkbox" checked={isChecked} onChange={() => toggleCooperation(option.id)} className="w-5 h-5 rounded border-soil-300 text-field-600 focus:ring-field-500" />
                      <span className={`text-sm font-body ${isChecked ? 'text-field-800 font-medium' : 'text-soil-600'}`}>{option.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
          <button onClick={handleContinue} disabled={!gusResult}
            className="w-full min-h-[48px] bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold rounded-button transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-body">Dalej</button>
          {isPartner && <div className="text-center"><button onClick={handleNoCompany} className="text-soil-400 hover:text-soil-500 text-sm underline underline-offset-2 font-body">Nie mam firmy</button></div>}
        </div>
      </div>
    </div>
  );
}

export default function CompanyPage() {
  return <Suspense fallback={<div className="min-h-screen bg-soil-50 flex items-center justify-center"><p className="text-soil-400 font-body">Ladowanie...</p></div>}><CompanyContent /></Suspense>;
}
