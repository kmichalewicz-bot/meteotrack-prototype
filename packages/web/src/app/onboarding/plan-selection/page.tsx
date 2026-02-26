'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Logo } from '@/components/auth/logo';
import { OnboardingStepper } from '@/components/onboarding/onboarding-stepper';

const steps = ['Witaj', 'Gospodarstwo', 'Pola', 'Plan', 'Gotowe'];

const plans = [
  { id: 'free', name: 'Darmowy', price: '0 PLN', priceDetail: 'na zawsze', features: ['Do 50 ha', 'Do 3 pol', 'Podstawowa prognoza pogody', 'Wyniki badan gleby', 'Mapy nutrientow'], cta: 'Zacznij za darmo' },
  { id: 'basic', name: 'Podstawowy', price: '20 PLN', priceDetail: '/ha/rok', badge: 'Najpopularniejszy', features: ['Do 200 ha', 'Nieograniczona liczba pol', 'Plany nawozowe IUNG', 'Alerty pogodowe SMS', 'Porownania regionalne', 'Eksport raportow'], cta: 'Wyprobuj 14 dni za darmo', highlighted: true },
  { id: 'pro', name: 'Profesjonalny', price: '40 PLN', priceDetail: '/ha/rok', features: ['Bez limitow', 'Mapy VRA/VRS', 'Copilot AI (asystent)', 'Marketplace nawozow', 'Scenariusze what-if', 'Ekoschema optimizer', 'Priorytetowe wsparcie'], cta: 'Wyprobuj 14 dni za darmo' },
];

export default function PlanSelectionPage() {
  const router = useRouter(); const { isAuthenticated, isLoading } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState('free');
  useEffect(() => { if (!isLoading && !isAuthenticated) router.replace('/login'); }, [isLoading, isAuthenticated, router]);
  if (isLoading || !isAuthenticated) return <div className="min-h-screen bg-soil-50 flex items-center justify-center"><p className="text-soil-400 font-body">Ladowanie...</p></div>;

  return (
    <div className="min-h-screen bg-soil-50 flex flex-col items-center px-4 py-8">
      <div className="w-full max-w-3xl flex flex-col items-center gap-8 animate-fade-in-up">
        <Logo size="sm" showTagline={false} />
        <OnboardingStepper currentStep={3} steps={steps} />
        <div className="text-center"><h1 className="font-display text-3xl text-soil-900">Wybierz plan</h1><p className="text-soil-500 text-sm mt-2 font-body">Mozesz zmienic plan w kazdej chwili</p></div>
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((plan, i) => {
            const sel = selectedPlan === plan.id;
            return (
              <button key={plan.id} onClick={() => setSelectedPlan(plan.id)}
                className={`relative flex flex-col p-6 rounded-card border-2 text-left transition-all animate-fade-in-up ${sel ? 'border-field-600 bg-white shadow-card-hover' : 'border-soil-200 bg-white hover:border-soil-300 hover:shadow-card'}`}
                style={{ animationDelay: `${i * 100}ms` }}>
                {plan.badge && <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-field-700 text-white text-xs font-medium px-3 py-1 rounded-full font-body">{plan.badge}</span>}
                <h3 className="font-body font-semibold text-lg text-soil-800 mb-2">{plan.name}</h3>
                <div className="flex items-baseline gap-1 mb-4"><span className="text-3xl font-mono font-bold text-soil-900">{plan.price}</span><span className="text-sm text-soil-500 font-body">{plan.priceDetail}</span></div>
                <ul className="flex-1 space-y-2 mb-6">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-soil-600 font-body">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-field-600 flex-shrink-0 mt-0.5"><path d="M3 8L6.5 11.5L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <div className={`w-full text-center py-2.5 rounded-button font-body font-medium text-sm transition-colors ${sel ? 'bg-field-700 text-white' : 'bg-soil-100 text-soil-600 hover:bg-soil-200'}`}>{plan.cta}</div>
              </button>
            );
          })}
        </div>
        <button onClick={() => router.push('/onboarding/ready')} className="min-h-[48px] px-8 bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold rounded-button transition-colors font-body">
          Kontynuuj z planem: {plans.find(p => p.id === selectedPlan)?.name}
        </button>
      </div>
    </div>
  );
}
