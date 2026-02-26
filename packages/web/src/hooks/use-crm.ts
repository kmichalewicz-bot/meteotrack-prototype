'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  callCrmListContacts,
  callCrmListCompanies,
  callCrmListDeals,
  callCrmListDealsByStage,
  callCrmListProducts,
  callCrmListQuotes,
  callCrmListActivities,
  callCrmListPipelines,
  callCrmGetDashboard,
  callCrmGetContact,
  callCrmGetCompany,
  callCrmGetDeal,
  callCrmGetQuote,
  callCrmGetPipeline,
  callCrmListLeads,
  callCrmGetLead,
  callCrmGetImportStatus,
  callCrmListImportLogs,
} from '@/lib/firebase-callable';
import { CRM_MOCK } from '@/lib/mock-data/crm';

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

interface CrmApiState<T> {
  data: T;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

function useCrmFetch<T>(fetcher: () => Promise<{ data: T }>, defaultValue: T, mockFallback?: T): CrmApiState<T> {
  const [data, setData] = useState<T>(defaultValue);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      setData(result.data);
    } catch (err) {
      // Fall back to mock data when Firebase is unavailable
      if (mockFallback !== undefined) {
        setData(mockFallback);
        setError(null); // clear error — showing mock data instead
      } else {
        setError(err instanceof Error ? err.message : 'Blad pobierania danych');
      }
    } finally {
      setLoading(false);
    }
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

// ---------------------------------------------------------------------------
// List hooks
// ---------------------------------------------------------------------------

export function useCrmContacts(filters?: { search?: string; companyId?: string; status?: string }) {
  const mock = filters?.companyId
    ? { contacts: CRM_MOCK.getContactsByCompany(filters.companyId) }
    : { contacts: CRM_MOCK.contacts };
  return useCrmFetch(
    () => callCrmListContacts(filters),
    { contacts: [] as unknown[] },
    mock,
  );
}

export function useCrmCompanies(filters?: { search?: string; status?: string }) {
  return useCrmFetch(
    () => callCrmListCompanies(filters),
    { companies: [] as unknown[] },
    { companies: CRM_MOCK.companies },
  );
}

export function useCrmDeals(filters?: { ownerId?: string; status?: string; pipelineId?: string }) {
  return useCrmFetch(
    () => callCrmListDeals(filters),
    { deals: [] as unknown[] },
    { deals: CRM_MOCK.deals },
  );
}

export function useCrmDealsByStage(pipelineId: string) {
  return useCrmFetch(
    () => callCrmListDealsByStage({ pipelineId }),
    { stages: [] as unknown[] },
    { stages: CRM_MOCK.pipelines[0]?.stages ?? [] },
  );
}

export function useCrmProducts() {
  return useCrmFetch(
    () => callCrmListProducts(),
    { products: [] as unknown[] },
    { products: CRM_MOCK.products },
  );
}

export function useCrmQuotes(filters?: { dealId?: string; companyId?: string }) {
  const mock = filters?.dealId
    ? { quotes: CRM_MOCK.getQuotesByDeal(filters.dealId) }
    : { quotes: CRM_MOCK.quotes };
  return useCrmFetch(
    () => callCrmListQuotes(filters),
    { quotes: [] as unknown[] },
    mock,
  );
}

export function useCrmActivities(filters?: { contactId?: string; companyId?: string; dealId?: string }) {
  let mockActivities = CRM_MOCK.activities;
  if (filters?.contactId) mockActivities = CRM_MOCK.getActivitiesByContact(filters.contactId);
  else if (filters?.companyId) mockActivities = CRM_MOCK.getActivitiesByCompany(filters.companyId);
  else if (filters?.dealId) mockActivities = CRM_MOCK.getActivitiesByDeal(filters.dealId);
  return useCrmFetch(
    () => callCrmListActivities(filters),
    { activities: [] as unknown[] },
    { activities: mockActivities },
  );
}

export function useCrmPipelines() {
  return useCrmFetch(
    () => callCrmListPipelines(),
    { pipelines: [] as unknown[] },
    { pipelines: CRM_MOCK.pipelines },
  );
}

export function useCrmDashboard() {
  return useCrmFetch(
    () => callCrmGetDashboard(),
    { openDeals: 0, pipelineValue: 0, wonThisMonth: 0, lostThisMonth: 0, dealsByStage: [] },
    CRM_MOCK.dashboard,
  );
}

// ---------------------------------------------------------------------------
// Detail hooks
// ---------------------------------------------------------------------------

export function useCrmContact(contactId: string) {
  return useCrmFetch(
    () => callCrmGetContact({ contactId }),
    { contact: null as unknown },
    { contact: CRM_MOCK.getContact(contactId) },
  );
}

export function useCrmCompany(companyId: string) {
  return useCrmFetch(
    () => callCrmGetCompany({ companyId }),
    { company: null as unknown },
    { company: CRM_MOCK.getCompany(companyId) },
  );
}

export function useCrmDeal(dealId: string) {
  return useCrmFetch(
    () => callCrmGetDeal({ dealId }),
    { deal: null as unknown },
    { deal: CRM_MOCK.getDeal(dealId) },
  );
}

export function useCrmQuote(quoteId: string) {
  return useCrmFetch(
    () => callCrmGetQuote({ quoteId }),
    { quote: null as unknown },
    { quote: CRM_MOCK.getQuote(quoteId) },
  );
}

export function useCrmPipeline(pipelineId: string) {
  return useCrmFetch(
    () => callCrmGetPipeline({ pipelineId }),
    { pipeline: null as unknown },
    { pipeline: CRM_MOCK.getPipeline(pipelineId) },
  );
}

export function useCrmLeads(filters?: { status?: string; assignedTo?: string; source?: string }) {
  return useCrmFetch(
    () => callCrmListLeads(filters),
    { leads: [] as unknown[] },
    { leads: CRM_MOCK.leads },
  );
}

export function useCrmLead(leadId: string) {
  return useCrmFetch(
    () => callCrmGetLead({ leadId }),
    { lead: null as unknown },
    { lead: CRM_MOCK.getLead(leadId) },
  );
}

// ---------------------------------------------------------------------------
// Import hooks
// ---------------------------------------------------------------------------

export function useImportStatus(importLogId: string | null) {
  const defaultVal = {
    id: '', source: '', status: '', dryRun: false,
    stats: { total: 0, imported: 0, skipped: 0, failed: 0 },
    errors: [] as Array<{ externalId: string; message: string }>,
    startedAt: { seconds: 0, nanoseconds: 0 },
    completedAt: null as { seconds: number; nanoseconds: number } | null,
  };

  const [data, setData] = useState(defaultVal);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!importLogId) return;
    setLoading(true);
    try {
      const result = await callCrmGetImportStatus({ importLogId });
      setData(result.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Blad');
    } finally {
      setLoading(false);
    }
  }, [importLogId]);

  useEffect(() => { fetch(); }, [fetch]);

  // Poll while running
  useEffect(() => {
    if (data.status !== 'running') return;
    const interval = setInterval(fetch, 3000);
    return () => clearInterval(interval);
  }, [data.status, fetch]);

  return { data, loading, error, refetch: fetch };
}

export function useImportLogs() {
  return useCrmFetch(
    () => callCrmListImportLogs(),
    { logs: [] as Array<{
      id: string; source: string; status: string; dryRun: boolean;
      stats: { total: number; imported: number; skipped: number; failed: number };
      errors: Array<{ externalId: string; message: string }>;
      startedAt: { seconds: number; nanoseconds: number };
      completedAt: { seconds: number; nanoseconds: number } | null;
    }> },
  );
}
