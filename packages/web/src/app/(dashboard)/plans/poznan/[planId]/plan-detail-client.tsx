'use client';

import { useState, useEffect } from 'react';
import { callGetFertilizationPlan } from '@/lib/firebase-callable';
import { DoseSummaryCard } from '@/components/fertilization/DoseSummaryCard';
import { LimingCard } from '@/components/fertilization/LimingCard';
import { SampleResultsTable } from '@/components/fertilization/SampleResultsTable';
import { NutrientBreakdownTable } from '@/components/fertilization/NutrientBreakdownTable';
import { Badge } from '@/components/ui/badge';

interface NutrientCalcData {
  uptake: number; uptakeCorrected: number; naturalLosses: number; totalDemand: number;
  naturalInflow: number; fertilizerInflow: number; totalInflow: number;
  boundaryNumber: number; delta: number; soilCorrectionPercent: number;
  doseBeforeCorrection: number; doseFinal: number;
}

interface SampleCalc {
  sampleId: string;
  P2O5: NutrientCalcData;
  K2O: NutrientCalcData;
  MgO: NutrientCalcData;
  limingDose: number | null;
}

interface PlanDetail {
  planId: string;
  crop: string;
  season: string;
  plannedYield: number;
  labMethod: string;
  soilCategory: string;
  status: string;
  fieldSummary: { P2O5: number; K2O: number; MgO: number; CaO: number };
  sampleCalculations: SampleCalc[];
  limingRequirement: { need: string; displayName: string; doseCaOTonPerHa: number } | null;
}

const statusConfig: Record<string, { label: string; variant: 'success' | 'warning' | 'neutral' | 'info' }> = {
  draft: { label: 'Szkic', variant: 'warning' },
  calculated: { label: 'Obliczony', variant: 'info' },
  approved: { label: 'Zatwierdzony', variant: 'success' },
  archived: { label: 'Archiwum', variant: 'neutral' },
};

export function PlanDetailClient({ planId }: { planId: string }) {
  const [plan, setPlan] = useState<PlanDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    if (!planId) return;
    callGetFertilizationPlan({ planId })
      .then((res) => setPlan(res.data as unknown as PlanDetail))
      .catch(() => setPlan(null))
      .finally(() => setLoading(false));
  }, [planId]);

  if (loading) {
    return <div className="text-center py-12 text-soil-400 animate-fade-in-up">Ladowanie planu...</div>;
  }

  if (!plan) {
    return <div className="text-center py-12 text-red-500 animate-fade-in-up">Nie znaleziono planu.</div>;
  }

  const status = statusConfig[plan.status] ?? statusConfig.draft;

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-soil-900">{plan.crop}</h1>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
          <p className="font-body text-sm text-soil-500 mt-1">
            Sezon {plan.season} &middot; Plon {plan.plannedYield} t/ha &middot;{' '}
            {plan.labMethod === 'egner' ? 'Egner-Riehm' : 'Mehlich M3'} &middot;{' '}
            Gleba {plan.soilCategory}
          </p>
        </div>
      </div>

      {/* Dose summary */}
      <DoseSummaryCard summary={plan.fieldSummary} />

      {/* Liming */}
      {plan.limingRequirement && <LimingCard liming={plan.limingRequirement} />}

      {/* Sample results table */}
      {plan.sampleCalculations.length > 0 && (
        <SampleResultsTable calculations={plan.sampleCalculations} />
      )}

      {/* Detailed breakdown per sample (expandable) */}
      {plan.sampleCalculations.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-soil-700">Rozbicie obliczen per probka</h2>
          {plan.sampleCalculations.map((calc) => (
            <div key={calc.sampleId}>
              <button
                onClick={() => setExpanded(expanded === calc.sampleId ? null : calc.sampleId)}
                className="w-full text-left px-4 py-2 rounded-lg border border-soil-200 bg-white hover:bg-soil-50 text-sm font-medium text-soil-700 transition-colors"
              >
                {expanded === calc.sampleId ? '\u25BC' : '\u25B6'} Probka {calc.sampleId}
              </button>
              {expanded === calc.sampleId && (
                <div className="mt-2">
                  <NutrientBreakdownTable
                    sampleId={calc.sampleId}
                    P2O5={calc.P2O5}
                    K2O={calc.K2O}
                    MgO={calc.MgO}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
