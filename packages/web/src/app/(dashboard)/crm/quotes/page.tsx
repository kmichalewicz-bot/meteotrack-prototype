'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCrmQuotes } from '@/hooks/use-crm';
import { Badge } from '@/components/ui/badge';

const STATUS_LABELS: Record<string, string> = {
  draft: 'Szkic',
  sent: 'Wyslana',
  viewed: 'Obejrzana',
  accepted: 'Zaakceptowana',
  rejected: 'Odrzucona',
  expired: 'Wygasla',
  superseded: 'Zastapiona',
};

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'error' | 'neutral'> = {
  draft: 'neutral',
  sent: 'warning',
  viewed: 'warning',
  accepted: 'success',
  rejected: 'error',
  expired: 'neutral',
  superseded: 'neutral',
};

function fmtPLN(value: number): string {
  return new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(value);
}

function fmtDate(ts: { seconds: number } | null): string {
  if (!ts) return '—';
  return new Date(ts.seconds * 1000).toLocaleDateString('pl-PL');
}

export default function QuotesPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const { data, loading, error } = useCrmQuotes();

  const quotes = (data.quotes ?? []) as Array<{
    id: string; quoteNumber: string; title: string; season: string;
    companyName?: string; contactName?: string;
    totalGross: number; status: string;
    validUntil: { seconds: number } | null;
    createdAt: { seconds: number };
  }>;

  const filtered = statusFilter
    ? quotes.filter((q) => q.status === statusFilter)
    : quotes;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-soil-900">Oferty</h1>
        <p className="font-body text-sm text-soil-500 mt-1">Zarzadzanie ofertami i wycenami.</p>
      </div>

      {error && (
        <div className="bg-harvest-100 border border-harvest-200 rounded-lg p-3 text-sm text-harvest-700 font-body">
          Nie udalo sie pobrac ofert. {error}
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center justify-between gap-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-soil-200 rounded-lg text-sm font-body text-soil-700 focus:outline-none focus:ring-2 focus:ring-field-500 focus:border-transparent"
        >
          <option value="">Wszystkie statusy</option>
          <option value="draft">Szkic</option>
          <option value="sent">Wyslana</option>
          <option value="viewed">Obejrzana</option>
          <option value="accepted">Zaakceptowana</option>
          <option value="rejected">Odrzucona</option>
        </select>
        <Link
          href="/crm/quotes/new"
          className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors"
        >
          + Nowa oferta
        </Link>
      </div>

      {/* Quotes Table */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-soil-50 border-b border-soil-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Numer</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Tytul</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Firma</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Sezon</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Wartosc brutto</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Wazna do</th>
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
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-soil-400 font-body">
                  {statusFilter ? 'Brak ofert o wybranym statusie' : 'Brak ofert — stworz pierwsza oferte'}
                </td>
              </tr>
            ) : (
              filtered.map((q) => (
                <tr key={q.id} className="hover:bg-soil-50 transition-colors">
                  <td className="px-4 py-3">
                    <Link href={`/crm/quotes/${q.id}`} className="text-sm font-mono font-medium text-field-600 hover:text-field-800">
                      {q.quoteNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-sm text-soil-700 font-body max-w-[200px] truncate">{q.title}</td>
                  <td className="px-4 py-3 text-sm text-soil-600 font-body">{q.companyName ?? '—'}</td>
                  <td className="px-4 py-3 text-sm text-soil-600 font-body">{q.season}</td>
                  <td className="px-4 py-3 text-sm text-soil-900 font-mono tabular-nums text-right font-medium">
                    {fmtPLN(q.totalGross)}
                  </td>
                  <td className="px-4 py-3 text-sm text-soil-600 font-body">{fmtDate(q.validUntil)}</td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_VARIANT[q.status] ?? 'neutral'} size="sm">
                      {STATUS_LABELS[q.status] ?? q.status}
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
