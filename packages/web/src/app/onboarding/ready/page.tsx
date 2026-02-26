'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Logo } from '@/components/auth/logo';
import { OnboardingStepper } from '@/components/onboarding/onboarding-stepper';

const steps = ['Witaj', 'Gospodarstwo', 'Pola', 'Plan', 'Gotowe'];
const quickActions = [
  { title: 'Sprawdz pogode', description: 'Prognoza na najblizsze 14 dni', href: '/weather', emoji: '☀️' },
  { title: 'Zobacz swoje pola', description: 'Przegladaj wyniki badan i status', href: '/fields', emoji: '🌾' },
  { title: 'Przejdz do dashboardu', description: 'Pelny przeglad gospodarstwa', href: '/dashboard', emoji: '📊' },
];

export default function ReadyPage() {
  const router = useRouter(); const { isAuthenticated, isLoading } = useAuth();
  useEffect(() => { if (!isLoading && !isAuthenticated) router.replace('/login'); }, [isLoading, isAuthenticated, router]);
  if (isLoading || !isAuthenticated) return <div className="min-h-screen bg-soil-50 flex items-center justify-center"><p className="text-soil-400 font-body">Ladowanie...</p></div>;

  return (
    <div className="min-h-screen bg-soil-50 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg flex flex-col items-center gap-8 animate-fade-in-up">
        <Logo size="sm" showTagline={false} />
        <OnboardingStepper currentStep={4} steps={steps} />
        <div className="text-center mt-4">
          <div className="w-16 h-16 mx-auto mb-4 bg-field-100 rounded-full flex items-center justify-center">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="text-field-700"><path d="M6 16L13 23L26 9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          <h1 className="font-display text-3xl text-soil-900 mb-2">Gotowe!</h1>
          <p className="text-soil-500 font-body text-lg">Twoje gospodarstwo jest skonfigurowane. Dobra robota.</p>
        </div>
        <div className="w-full grid grid-cols-1 gap-3">
          {quickActions.map((action, i) => (
            <button key={action.href} onClick={() => router.push(action.href)}
              className="flex items-center gap-4 p-4 bg-white rounded-card shadow-card hover:shadow-card-hover transition-all text-left animate-fade-in-up"
              style={{ animationDelay: `${i * 100}ms` }}>
              <span className="text-2xl">{action.emoji}</span>
              <div className="flex-1"><h3 className="font-body font-semibold text-soil-800">{action.title}</h3><p className="text-sm text-soil-500 font-body">{action.description}</p></div>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-soil-400 flex-shrink-0"><path d="M7 4L13 10L7 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
