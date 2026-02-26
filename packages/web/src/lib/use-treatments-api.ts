'use client';

import { useState, useEffect, useCallback } from 'react';
import { useMockData } from './mock-data-context';
import {
  callGetTreatmentDashboard,
  callListTreatmentTypes,
  callCreateTreatment,
} from './firebase-callable';
import {
  mockTreatments,
  mockTreatmentTypes,
  mockTreatmentStatusSummaries,
  mockTreatmentCategorySummaries,
} from './mock-data/treatments';
import type {
  TreatmentListItem,
  TreatmentTypeItem,
  TreatmentStatusSummary,
  TreatmentCategorySummary,
} from './mock-data/types';

// ---------------------------------------------------------------------------
// Shared state type
// ---------------------------------------------------------------------------
export type DataSource = 'backend' | 'demo';

interface ApiState<T> {
  data: T;
  loading: boolean;
  error: string | null;
  source: DataSource;
  refetch: () => void;
}

// ---------------------------------------------------------------------------
// Dashboard hook
// ---------------------------------------------------------------------------
export interface TreatmentDashboard {
  treatments: TreatmentListItem[];
  statusSummary: TreatmentStatusSummary[];
  categorySummary: TreatmentCategorySummary[];
  totalCost: number;
  totalAreaHa: number;
}

export function useTreatmentDashboard(): ApiState<TreatmentDashboard> {
  const { selectedFarmId, farm } = useMockData();
  const farmId = selectedFarmId === 'all' ? farm.id : selectedFarmId;

  const fallback: TreatmentDashboard = {
    treatments: mockTreatments,
    statusSummary: mockTreatmentStatusSummaries,
    categorySummary: mockTreatmentCategorySummaries,
    totalCost: mockTreatments.reduce((s, t) => s + t.total_cost, 0),
    totalAreaHa: mockTreatments.reduce((s, t) => s + t.treated_area_ha, 0),
  };

  const [data, setData] = useState<TreatmentDashboard>(fallback);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<DataSource>('demo');

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await callGetTreatmentDashboard({ farm_id: farmId });
      const d = res.data;
      setData({
        treatments: (d.treatments as TreatmentListItem[]) ?? [],
        statusSummary: (d.statusSummary as TreatmentStatusSummary[]) ?? [],
        categorySummary: (d.categorySummary as TreatmentCategorySummary[]) ?? [],
        totalCost: d.totalCost ?? 0,
        totalAreaHa: d.totalAreaHa ?? 0,
      });
      setSource('backend');
    } catch {
      // Backend unavailable - use mock data
      setData(fallback);
      setSource('demo');
    } finally {
      setLoading(false);
    }
  }, [farmId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, source, refetch: fetch };
}

// ---------------------------------------------------------------------------
// Treatment types hook
// ---------------------------------------------------------------------------
export function useTreatmentTypes(): ApiState<TreatmentTypeItem[]> {
  const { selectedFarmId, farm } = useMockData();
  const farmId = selectedFarmId === 'all' ? farm.id : selectedFarmId;

  const [data, setData] = useState<TreatmentTypeItem[]>(mockTreatmentTypes);
  const [loading, setLoading] = useState(true);
  const error: string | null = null;
  const [source, setSource] = useState<DataSource>('demo');

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await callListTreatmentTypes({ farm_id: farmId });
      setData((res.data.types as TreatmentTypeItem[]) ?? []);
      setSource('backend');
    } catch {
      setData(mockTreatmentTypes);
      setSource('demo');
    } finally {
      setLoading(false);
    }
  }, [farmId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, source, refetch: fetch };
}

// ---------------------------------------------------------------------------
// Create treatment mutation
// ---------------------------------------------------------------------------
export function useCreateTreatment() {
  const { selectedFarmId, farm } = useMockData();
  const farmId = selectedFarmId === 'all' ? farm.id : selectedFarmId;
  const [submitting, setSubmitting] = useState(false);

  const execute = useCallback(async (params: Omit<Parameters<typeof callCreateTreatment>[0], 'farm_id'>) => {
    setSubmitting(true);
    try {
      const res = await callCreateTreatment({ ...params, farm_id: farmId });
      return { success: true as const, data: res.data };
    } catch (err: unknown) {
      return { success: false as const, error: (err as Error).message };
    } finally {
      setSubmitting(false);
    }
  }, [farmId]);

  return { execute, submitting };
}
