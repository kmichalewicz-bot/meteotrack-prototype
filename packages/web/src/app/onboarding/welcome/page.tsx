'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Logo } from '@/components/auth/logo';
import { OnboardingStepper } from '@/components/onboarding/onboarding-stepper';

const steps = ['Witaj', 'Gospodarstwo', 'Pola', 'Plan', 'Gotowe'];

export default function WelcomePage() {
  const router = useRouter(); const { user, isAuthenticated, isLoading } = useAuth();
  useEffect(() => { if (!isLoading && !isAuthenticated) router.replace('/login'); }, [isLoading, isAuthenticated, router]);
  if (isLoading || !isAuthenticated) return <div className="min-h-screen bg-soil-50 flex items-center justify-center"><p className="text-soil-400 font-body">Ladowanie...</p></div>;

  return (
    <div className="min-h-screen bg-soil-50 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg flex flex-col items-center gap-8 animate-fade-in-up">
        <Logo size="sm" showTagline={false} />
        <OnboardingStepper currentStep={0} steps={steps} />
        <div className="text-center mt-4">
          <h1 className="font-display text-3xl text-soil-900 mb-3">Witaj{user?.display_name ? `, ${user.display_name}` : ''}!</h1>
          <p className="text-soil-500 font-body text-lg max-w-sm mx-auto leading-relaxed">Za chwile skonfigurujemy Twoje gospodarstwo. Zajmie to ok. 2 minuty.</p>
        </div>
        <div className="bg-white rounded-card shadow-card p-6 w-full max-w-sm">
          <h3 className="font-body font-semibold text-soil-800 mb-3">Co Cie czeka:</h3>
          <ul className="space-y-2.5">
            {['Podasz dane gospodarstwa', 'Dodasz swoje pola', 'Wybierzesz plan (darmowy!)'].map((item, i) => (
              <li key={i} className="flex items-center gap-3 text-soil-600 font-body text-sm">
                <div className="w-5 h-5 rounded-full bg-field-100 flex items-center justify-center flex-shrink-0"><span className="text-field-700 text-xs font-mono font-bold">{i + 1}</span></div>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <button onClick={() => router.push('/onboarding/add-farm')}
          className="w-full max-w-sm min-h-[48px] bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold rounded-button transition-colors font-body text-lg">Zaczynamy</button>
      </div>
    </div>
  );
}
