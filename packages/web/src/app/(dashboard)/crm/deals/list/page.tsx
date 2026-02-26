'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useCrmDeals } from '@/hooks/use-crm';
import { Badge } from '@/components/ui/badge';

interface Deal {
  id: string;
  name: string;
  companyName: string;
  stageName: string;
  value: number;
  season: string;
  status: 'open' | 'won' | 'lost' | 'seasonal_hold';
  ownerId: string;
  stageId: string;
}

const STATUS_MAP: Record<Deal['status'], { label: string; variant: 'info' | 'success' | 'error' | 'warning' }> = {
  open: { label: 'Otwarta', variant: 'info' },
  won: { label: 'Wygrana', variant: 'success' },
  lost: { label: 'Przegrana', variant: 'error' },
  seasonal_hold: { label: 'Wstrzymana', variant: 'warning' },
};

export default function DealsListPage() {
  const { data, loading, error } = useCrmDeals();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const deals = (data.deals ?? []) as Deal[];
    const term = search.toLowerCase().trim();
    if (!term) return deals;
    return deals.filter(
      (d) =>
        d.name.toLowerCase().includes(term) ||
        d.companyName.toLowerCase().includes(term),
    );
  }, [data.deals, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-soil-900">
            Transakcje &mdash; lista
          </h1>
          <p className="font-body text-sm text-soil-500 mt-1">
            Widok tabelaryczny transakcji.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/crm/deals"
            className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50 transition-colors"
          >
            Widok Kanban
          </Link>
          <button className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors">
            + Dodaj transakcj&#x119;
          </button>
        </div>
      </div>

      {/* Search */}
      <div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Szukaj po nazwie lub firmie..."
          className="w-full max-w-md px-4 py-2 border border-soil-200 rounded-lg text-sm font-body text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-500 focus:border-field-500"
        />
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700 font-body">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-soil-50 border-b border-soil-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Nazwa</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Firma</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Etap</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Warto&#x15B;&#x107; (PLN)</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Sezon</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Status</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Opiekun</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-soil-100">
            {loading && (
              <>
                {Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-soil-100 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))}
              </>
            )}

            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-12 text-soil-400 font-body">
                  {search.trim() ? 'Brak wynikow dla wyszukiwania' : 'Brak transakcji'}
                </td>
              </tr>
            )}

            {!loading &&
              filtered.map((deal) => {
                const st = STATUS_MAP[deal.status] ?? STATUS_MAP.open;
                return (
                  <tr key={deal.id} className="hover:bg-soil-50/50 transition-colors">
                    <td className="px-4 py-3 text-sm">
                      <Link
                        href={`/crm/deals/${deal.id}`}
                        className="font-medium text-soil-900 hover:text-field-700 transition-colors"
                      >
                        {deal.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-sm font-body text-soil-700">{deal.companyName}</td>
                    <td className="px-4 py-3 text-sm">
                      <Badge variant="info">{deal.stageName}</Badge>
                    </td>
                    <td className="px-4 py-3 text-sm font-mono tabular-nums text-right text-soil-900">
                      {deal.value.toLocaleString('pl-PL')}
                    </td>
                    <td className="px-4 py-3 text-sm font-body text-soil-700">{deal.season}</td>
                    <td className="px-4 py-3 text-sm">
                      <Badge variant={st.variant}>{st.label}</Badge>
                    </td>
                    <td className="px-4 py-3 text-sm font-body text-soil-700">{deal.ownerId}</td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
