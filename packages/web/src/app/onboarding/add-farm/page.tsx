'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Logo } from '@/components/auth/logo';
import { OnboardingStepper } from '@/components/onboarding/onboarding-stepper';

const steps = ['Witaj', 'Gospodarstwo', 'Pola', 'Plan', 'Gotowe'];

export default function AddFarmPage() {
  const router = useRouter(); const { isAuthenticated, isLoading } = useAuth();
  const [farmName, setFarmName] = useState(''); const [location, setLocation] = useState(''); const [hectares, setHectares] = useState('');
  useEffect(() => { if (!isLoading && !isAuthenticated) router.replace('/login'); }, [isLoading, isAuthenticated, router]);
  if (isLoading || !isAuthenticated) return <div className="min-h-screen bg-soil-50 flex items-center justify-center"><p className="text-soil-400 font-body">Ladowanie...</p></div>;

  return (
    <div className="min-h-screen bg-soil-50 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg flex flex-col items-center gap-8 animate-fade-in-up">
        <Logo size="sm" showTagline={false} />
        <OnboardingStepper currentStep={1} steps={steps} />
        <div className="text-center"><h1 className="font-display text-3xl text-soil-900">Twoje gospodarstwo</h1><p className="text-soil-500 text-sm mt-2 font-body">Podaj podstawowe informacje</p></div>
        <div className="w-full max-w-sm flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Nazwa gospodarstwa</label>
            <input type="text" value={farmName} onChange={(e) => setFarmName(e.target.value)} placeholder="np. Gospodarstwo Kowalski"
              className="w-full min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body" />
          </div>
          <div>
            <label className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Lokalizacja <span className="text-soil-400">(opcjonalnie)</span></label>
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="np. Swarzedz, woj. wielkopolskie"
              className="w-full min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body" />
          </div>
          <div>
            <label className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Powierzchnia <span className="text-soil-400">(opcjonalnie)</span></label>
            <div className="flex items-center gap-2">
              <input type="number" value={hectares} onChange={(e) => setHectares(e.target.value)} min="0" placeholder="np. 180"
                className="flex-1 min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body" />
              <span className="text-soil-500 font-body font-medium">ha</span>
            </div>
          </div>
          <button onClick={() => router.push('/onboarding/add-fields')} disabled={!farmName.trim()}
            className="w-full min-h-[48px] bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold rounded-button transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-body mt-2">Dalej</button>
        </div>
      </div>
    </div>
  );
}
