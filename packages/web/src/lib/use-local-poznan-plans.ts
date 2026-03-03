'use client';

import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'meteotrack:poznan-plans';

export interface LocalPoznanPlan {
  planId: string;
  crop: string;
  cropName: string;
  season: string;
  plannedYield: number;
  labMethod: string;
  soilCategory: string;
  fieldId: string;
  fieldName: string;
  status: string;
  fieldSummary: { P2O5: number; K2O: number; MgO: number; CaO: number };
  sampleCalculations: unknown[];
  limingRequirement: unknown | null;
  sampleCount: number;
  createdAt: string;
  /** Raw sample inputs for session restore */
  rawSamples?: Array<{ id: string; P: string; K: string; Mg: string; pH: string; soilCategory: string }>;
  /** Yield corrections for session restore */
  rawYieldCorrections?: { P: string; K: string; Mg: string };
  /** Mineral fertilizer inputs for session restore */
  rawMinerals?: Array<{ name: string; dose: string; N: string; P2O5: string; K2O: string; MgO: string }>;
  /** Farm ID for session restore */
  farmId?: string;
}

function readPlans(): LocalPoznanPlan[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writePlans(plans: LocalPoznanPlan[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
}

export function useLocalPoznanPlans() {
  const [plans, setPlans] = useState<LocalPoznanPlan[]>([]);

  useEffect(() => {
    setPlans(readPlans());
  }, []);

  const savePlan = useCallback((plan: LocalPoznanPlan) => {
    setPlans((prev) => {
      const existing = prev.findIndex((p) => p.planId === plan.planId);
      const next = [...prev];
      if (existing >= 0) {
        next[existing] = plan;
      } else {
        next.unshift(plan);
      }
      writePlans(next);
      return next;
    });
  }, []);

  const deletePlan = useCallback((planId: string) => {
    setPlans((prev) => {
      const next = prev.filter((p) => p.planId !== planId);
      writePlans(next);
      return next;
    });
  }, []);

  const getPlan = useCallback((planId: string) => {
    return readPlans().find((p) => p.planId === planId) ?? null;
  }, []);

  return { plans, savePlan, deletePlan, getPlan };
}
