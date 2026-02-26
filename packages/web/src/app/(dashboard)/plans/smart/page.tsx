'use client';

import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useLocalSmartPlans } from '@/lib/use-local-smart-plans';

const statusConfig: Record<string, { label: string; variant: 'success' | 'warning' | 'neutral' | 'info' }> = {
  draft: { label: 'Szkic', variant: 'warning' },
  calculated: { label: 'Obliczony', variant: 'info' },
};

export default function SmartPlansListPage() {
  const { plans, deletePlan } = useLocalSmartPlans();

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-soil-900">Inteligentny Plan Nawozenia</h1>
          <p className="font-body text-sm text-soil-500 mt-1">
            NPK + Mg + S + CaO &middot; Kalkulacja strefowa &middot; {plans.length} planow
          </p>
        </div>
        <Link
          href="/plans/smart/new"
          className="inline-flex items-center gap-2 rounded-lg bg-field-600 px-4 py-2.5 text-sm font-display font-semibold text-white hover:bg-field-700 transition-colors"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Nowy plan
        </Link>
      </div>

      {/* Empty state */}
      {plans.length === 0 && (
        <Card className="p-12 text-center">
          <div className="text-4xl mb-3">🌱</div>
          <h3 className="font-display font-semibold text-soil-700 mb-1">Brak planow</h3>
          <p className="font-body text-sm text-soil-500 mb-4">
            Stworz pierwszy inteligentny plan nawozenia
          </p>
          <Link
            href="/plans/smart/new"
            className="inline-flex items-center gap-2 rounded-lg bg-field-600 px-4 py-2.5 text-sm font-display font-semibold text-white hover:bg-field-700 transition-colors"
          >
            Stworz plan
          </Link>
        </Card>
      )}

      {/* Plans list — click to edit */}
      <div className="space-y-3">
        {plans.map((plan, index) => {
          const status = statusConfig[plan.status] ?? statusConfig.draft;
          return (
            <Link
              key={plan.planId}
              href={`/plans/smart/new?edit=${plan.planId}`}
              className="block"
            >
              <Card
                className="p-5 animate-fade-in-up hover:shadow-md hover:border-field-300 transition-all cursor-pointer"
                style={{ animationDelay: `${index * 60}ms` } as React.CSSProperties}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-semibold text-soil-900">{plan.cropName}</h3>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </div>
                    <p className="font-body text-sm text-soil-500 mt-0.5">
                      {plan.fieldName} &middot; {plan.season} &middot; {plan.plannedYield} t/ha &middot; {plan.sampleCount} stref
                      {plan.fieldArea && <span> &middot; {plan.fieldArea} ha</span>}
                    </p>
                    <div className="flex gap-3 mt-2">
                      {[
                        { label: 'N', value: plan.fieldSummary.N, color: 'text-green-700' },
                        { label: 'P₂O₅', value: plan.fieldSummary.P2O5, color: 'text-orange-700' },
                        { label: 'K₂O', value: plan.fieldSummary.K2O, color: 'text-purple-700' },
                        { label: 'MgO', value: plan.fieldSummary.MgO, color: 'text-teal-700' },
                        { label: 'S', value: plan.fieldSummary.S, color: 'text-amber-600' },
                      ].map(n => (
                        <span key={n.label} className={`text-xs font-mono font-bold ${n.color}`}>
                          {n.label}: {Math.round(n.value)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-soil-400">{plan.createdAt}</span>
                    <button
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); deletePlan(plan.planId); }}
                      className="text-soil-400 hover:text-red-500 transition-colors p-1"
                      title="Usun plan"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                      </svg>
                    </button>
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
