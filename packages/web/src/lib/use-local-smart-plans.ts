'use client';

import { useState, useCallback, useEffect } from 'react';
import type { SmartFieldSummary, SmartSampleResult } from '@meteotrack/ctx-precision-ag-smart';

const STORAGE_KEY = 'meteotrack:smart-plans';

export interface LocalSmartPlan {
  planId: string;
  cropId: string;
  cropName: string;
  season: string;
  plannedYield: number;
  fieldId: string;
  fieldName: string;
  fieldArea: number;
  status: 'draft' | 'calculated';
  fieldSummary: SmartFieldSummary;
  sampleResults: SmartSampleResult[];
  sampleCount: number;
  /** Straw type and amount (optional) */
  straw?: { type: string; amount: number };
  /** Organic fertilizer (optional) */
  organic?: { fertilizerId: string; dose: number; year: 1 | 2 | 3 };
  /** Soil correction percentage 0-100 */
  correctionPct?: number;
  /** Selected mineral fertilizers per nutrient */
  mineralSelections?: Record<string, string>;
  /** Custom fertilizer prices */
  customPrices?: Record<string, number>;
  /** Custom crop selling price */
  cropPrice?: number;
  createdAt: string;
}

function readPlans(): LocalSmartPlan[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writePlans(plans: LocalSmartPlan[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
}

export function useLocalSmartPlans() {
  const [plans, setPlans] = useState<LocalSmartPlan[]>([]);

  useEffect(() => {
    setPlans(readPlans());
  }, []);

  const savePlan = useCallback((plan: LocalSmartPlan) => {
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
