'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useLocalPoznanPlans } from '@/lib/use-local-poznan-plans';
import { callListFertilizationPlans } from '@/lib/firebase-callable';
import { signInAnonymously } from 'firebase/auth';
import { auth } from '@/lib/firebase';

const USE_EMULATORS = process.env.NEXT_PUBLIC_USE_EMULATORS === 'true';

const statusConfig: Record<string, { label: string; variant: 'success' | 'warning' | 'neutral' | 'info' }> = {
  draft: { label: 'Szkic', variant: 'warning' },
  calculated: { label: 'Obliczony', variant: 'info' },
  approved: { label: 'Zatwierdzony', variant: 'success' },
  archived: { label: 'Archiwum', variant: 'neutral' },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PlanItem = any;

export default function PoznanPlansPage() {
  const { plans: localPlans, deletePlan } = useLocalPoznanPlans();
  const [firestorePlans, setFirestorePlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(USE_EMULATORS);

  // Load plans from Firestore when emulators are available
  useEffect(() => {
    if (!USE_EMULATORS) return;
    (async () => {
      try {
        if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
        const res = await callListFertilizationPlans({});
        const plans = (res.data.plans ?? []) as PlanItem[];
        setFirestorePlans(plans);
      } catch (err) {
        console.warn('[Emulator] Failed to load plans from Firestore:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Merge: show Firestore plans + any local plans not yet in Firestore
  const firestoreIds = new Set(firestorePlans.map((p: PlanItem) => p.id ?? p.planId));
  const mergedPlans = [
    ...firestorePlans.map((p: PlanItem) => ({
      planId: p.id ?? p.planId,
      cropName: p.crop ?? p.cropName ?? 'N/A',
      season: p.season ?? '',
      fieldName: p.fieldName ?? '',
      status: p.status ?? 'draft',
      fieldSummary: p.fieldSummary ?? { P2O5: 0, K2O: 0, MgO: 0, CaO: 0 },
      sampleCount: p.samples?.length ?? p.sampleCount ?? 0,
      plannedYield: p.plannedYield ?? 0,
      source: 'firestore' as const,
    })),
    ...localPlans
      .filter((lp) => !firestoreIds.has(lp.planId))
      .map((lp) => ({ ...lp, source: 'local' as const })),
  ];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-soil-900">Plany nawożenia — Szkoła Poznańska</h1>
          <p className="font-body text-sm text-soil-500 mt-1">
            {loading ? 'Ładowanie...' : `${mergedPlans.length} ${mergedPlans.length === 1 ? 'plan' : 'planów'}`}
          </p>
        </div>
        <Link
          href="/plans/poznan/new"
          className="inline-flex items-center gap-2 rounded-lg bg-field-600 px-4 py-2.5 text-sm font-display font-semibold text-white hover:bg-field-700 transition-colors"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Nowy plan
        </Link>
      </div>

      {!loading && mergedPlans.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-soil-500 mb-4">Nie masz jeszcze planów nawożenia.</p>
          <Link
            href="/plans/poznan/new"
            className="inline-flex items-center gap-2 rounded-lg bg-field-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-field-700 transition-colors"
          >
            Utwórz pierwszy plan
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {mergedPlans.map((plan, index) => {
            const status = statusConfig[plan.status] ?? statusConfig.draft;
            const isLocal = plan.source === 'local';
            const editHref = isLocal ? `/plans/poznan/new?edit=${plan.planId}` : `/plans/poznan/${plan.planId}`;
            return (
              <Link key={plan.planId} href={editHref} className="block">
                <Card
                  className="p-6 animate-fade-in-up hover:shadow-md hover:border-field-300 transition-all cursor-pointer"
                  style={{ animationDelay: `${index * 80}ms` } as React.CSSProperties}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-soil-900">{plan.cropName}</h3>
                      <Badge variant={status.variant}>{status.label}</Badge>
                      {plan.source === 'firestore' && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-100 text-green-700">Firestore</span>
                      )}
                      {plan.source === 'local' && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-yellow-100 text-yellow-700">Local</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-soil-500">{plan.season}</span>
                      {plan.fieldName && (
                        <span className="text-sm text-soil-400">· {plan.fieldName}</span>
                      )}
                      {isLocal && (
                        <button
                          onClick={(e) => { e.preventDefault(); e.stopPropagation(); deletePlan(plan.planId); }}
                          className="text-xs text-red-400 hover:text-red-600 transition-colors"
                          title="Usuń plan"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-6 text-sm">
                    <div>
                      <span className="text-soil-400">P₂O₅: </span>
                      <span className="font-mono font-semibold text-orange-700">{Math.round(plan.fieldSummary.P2O5)}</span>
                      <span className="text-soil-300 text-xs ml-0.5">kg/ha</span>
                    </div>
                    <div>
                      <span className="text-soil-400">K₂O: </span>
                      <span className="font-mono font-semibold text-purple-700">{Math.round(plan.fieldSummary.K2O)}</span>
                      <span className="text-soil-300 text-xs ml-0.5">kg/ha</span>
                    </div>
                    <div>
                      <span className="text-soil-400">MgO: </span>
                      <span className="font-mono font-semibold text-teal-700">{Math.round(plan.fieldSummary.MgO)}</span>
                      <span className="text-soil-300 text-xs ml-0.5">kg/ha</span>
                    </div>
                    {plan.fieldSummary.CaO > 0 && (
                      <div>
                        <span className="text-soil-400">CaO: </span>
                        <span className="font-mono font-semibold text-amber-700">{Math.round(plan.fieldSummary.CaO)}</span>
                        <span className="text-soil-300 text-xs ml-0.5">kg/ha</span>
                      </div>
                    )}
                    <div className="ml-auto text-soil-400">
                      {plan.sampleCount} {plan.sampleCount === 1 ? 'próbka' : 'próbek'} · {plan.plannedYield} t/ha
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
