'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

interface PlanInfo {
  id: string;
  name: string;
  price: string;
  color: string;
  bgColor: string;
}

const PLANS: Record<string, PlanInfo> = {
  free: { id: 'free', name: 'Darmowy', price: '0 PLN', color: 'text-soil-600', bgColor: 'bg-soil-100' },
  basic: { id: 'basic', name: 'Podstawowy', price: '20 PLN/ha/rok', color: 'text-field-800', bgColor: 'bg-field-100' },
  pro: { id: 'pro', name: 'Profesjonalny', price: '40 PLN/ha/rok', color: 'text-harvest-700', bgColor: 'bg-harvest-100' },
};

export function PlanTab() {
  const router = useRouter();
  const { user } = useAuth();

  // Plan info could come from user claims or a dedicated query.
  // For now we derive from what's available or default to free.
  const currentPlanId = (user as unknown as Record<string, unknown>)?.plan as string ?? 'free';
  const plan = PLANS[currentPlanId] ?? PLANS.free;

  return (
    <div className="flex flex-col gap-6 animate-fade-in-up">
      {/* Current plan */}
      <div className="bg-white rounded-card shadow-card p-5">
        <h3 className="font-display text-base text-soil-900 mb-4">Aktualny plan</h3>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className={`text-sm font-semibold px-3 py-1.5 rounded-lg ${plan.bgColor} ${plan.color} font-body`}>
              {plan.name}
            </span>
            <span className="text-soil-500 text-sm font-body">{plan.price}</span>
          </div>
          <button
            onClick={() => router.push('/plans')}
            className="text-sm text-field-700 hover:text-field-800 font-medium font-body underline underline-offset-2"
          >
            Zmien plan
          </button>
        </div>
      </div>

      {/* Plan features comparison */}
      <div className="bg-white rounded-card shadow-card p-5">
        <h3 className="font-display text-base text-soil-900 mb-4">Porownanie planow</h3>
        <div className="grid grid-cols-3 gap-3">
          {Object.values(PLANS).map((p) => {
            const isActive = p.id === currentPlanId;
            return (
              <div
                key={p.id}
                className={`rounded-lg border p-4 transition-all ${
                  isActive ? 'border-field-600 bg-field-50' : 'border-soil-200'
                }`}
              >
                <p className={`text-sm font-semibold font-body ${isActive ? 'text-field-800' : 'text-soil-700'}`}>
                  {p.name}
                </p>
                <p className="text-xs text-soil-500 mt-1 font-body">{p.price}</p>
                {isActive && (
                  <p className="text-[10px] font-medium text-field-700 mt-2 font-body">Aktualny</p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Upgrade CTA for free users */}
      {currentPlanId === 'free' && (
        <div className="bg-field-50 rounded-card border border-field-200 p-5">
          <h3 className="font-display text-base text-field-900 mb-2">Odblokuj pelny potencjal</h3>
          <p className="text-field-700 text-sm font-body mb-4">
            Przejdz na plan Podstawowy i zyskaj nieograniczony dostep do analiz gleby, planow nawozowych i raportow.
          </p>
          <button
            onClick={() => router.push('/plans')}
            className="min-h-[44px] px-6 bg-field-700 hover:bg-field-800 text-white font-semibold rounded-button transition-colors font-body text-sm"
          >
            Zobacz plany
          </button>
        </div>
      )}
    </div>
  );
}
