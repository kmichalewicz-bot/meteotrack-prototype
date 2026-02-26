'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCrmLeads } from '@/hooks/use-crm';
import { Badge } from '@/components/ui/badge';

const STATUS_LABELS: Record<string, string> = {
  new: 'Nowy',
  contacted: 'Skontaktowany',
  interested: 'Zainteresowany',
  qualified: 'Zakwalifikowany',
  rejected: 'Odrzucony',
  converted: 'Skonwertowany',
};

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'error' | 'neutral'> = {
  new: 'neutral',
  contacted: 'warning',
  interested: 'warning',
  qualified: 'success',
  rejected: 'error',
  converted: 'success',
};

const SOURCE_LABELS: Record<string, string> = {
  manual: 'Reczny',
  import: 'Import',
  referral: 'Polecenie',
  inbound: 'Przychodzacy',
  campaign: 'Kampania',
};

function fmtDate(ts: { seconds: number } | null): string {
  if (!ts) return '—';
  return new Date(ts.seconds * 1000).toLocaleDateString('pl-PL');
}

export default function LeadsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const { data, loading, error } = useCrmLeads(
    statusFilter ? { status: statusFilter } : undefined,
  );

  const leads = (data.leads ?? []) as Array<{
    id: string; phoneNumber: string;
    firstName: string | null; lastName: string | null;
    regionId: string; estimatedHectares: number | null;
    estimatedCropTypes: string[];
    source: string; pipelineStatus: string;
    assignedTo: string | null;
    lastContactedAt: { seconds: number } | null;
    nextFollowUpAt: { seconds: number } | null;
    createdAt: { seconds: number };
  }>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-soil-900">Leady</h1>
        <p className="font-body text-sm text-soil-500 mt-1">Zarzadzanie potencjalnymi klientami.</p>
      </div>

      {error && (
        <div className="bg-harvest-100 border border-harvest-200 rounded-lg p-3 text-sm text-harvest-700 font-body">
          Nie udalo sie pobrac leadow. {error}
        </div>
      )}

      {/* Filters + Actions */}
      <div className="flex items-center justify-between gap-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-soil-200 rounded-lg text-sm font-body text-soil-700 focus:outline-none focus:ring-2 focus:ring-field-500 focus:border-transparent"
        >
          <option value="">Wszystkie statusy</option>
          <option value="new">Nowy</option>
          <option value="contacted">Skontaktowany</option>
          <option value="interested">Zainteresowany</option>
          <option value="qualified">Zakwalifikowany</option>
          <option value="rejected">Odrzucony</option>
          <option value="converted">Skonwertowany</option>
        </select>
        <button className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors">
          + Dodaj lead
        </button>
      </div>

      {/* Leads Table */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-soil-50 border-b border-soil-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Imie i nazwisko</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Telefon</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Region</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Hektary</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Zrodlo</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Follow-up</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-soil-100">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  {Array.from({ length: 7 }).map((_, j) => (
                    <td key={j} className="px-4 py-3"><div className="h-4 bg-soil-100 rounded w-3/4" /></td>
                  ))}
                </tr>
              ))
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-soil-400 font-body">
                  {statusFilter ? 'Brak leadow o wybranym statusie' : 'Brak leadow — dodaj pierwszego leada'}
                </td>
              </tr>
            ) : (
              leads.map((l) => (
                <tr key={l.id} className="hover:bg-soil-50 transition-colors">
                  <td className="px-4 py-3">
                    <Link href={`/crm/leads/${l.id}`} className="text-sm font-medium text-soil-900 hover:text-field-600">
                      {l.firstName ?? '?'} {l.lastName ?? ''}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-sm text-soil-600 font-mono tabular-nums">{l.phoneNumber}</td>
                  <td className="px-4 py-3 text-sm text-soil-600 font-body">{l.regionId}</td>
                  <td className="px-4 py-3 text-sm text-soil-700 font-mono tabular-nums text-right">
                    {l.estimatedHectares != null ? `${l.estimatedHectares} ha` : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="neutral" size="sm">{SOURCE_LABELS[l.source] ?? l.source}</Badge>
                  </td>
                  <td className="px-4 py-3 text-sm text-soil-600 font-body">{fmtDate(l.nextFollowUpAt)}</td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_VARIANT[l.pipelineStatus] ?? 'neutral'} size="sm">
                      {STATUS_LABELS[l.pipelineStatus] ?? l.pipelineStatus}
                    </Badge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
