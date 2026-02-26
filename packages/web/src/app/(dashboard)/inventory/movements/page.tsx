'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { InventoryNav } from '@/components/inventory/inventory-nav';
import { DataSourceBadge } from '@/components/inventory/data-source-badge';
import { useStockMovements } from '@/lib/use-inventory-api';

const directionConfig = {
  in: { label: 'Przyjecie', variant: 'success' as const, arrow: '+' },
  out: { label: 'Wydanie', variant: 'error' as const, arrow: '-' },
};

const categoryLabels: Record<string, string> = {
  seed: 'Nasiona', fertilizer: 'Nawozy', pesticide: 'Srodki ochrony',
  fuel: 'Paliwo', spare_parts: 'Czesci', other: 'Inne',
};

const sourceLabels: Record<string, string> = {
  purchase: 'Zakup', production: 'Produkcja', transfer: 'Przesun',
  adjustment: 'Korekta', field_application: 'Zastosowanie polowe', refueling: 'Tankowanie',
};

function toDate(v: unknown): Date {
  if (v instanceof Date) return v;
  if (typeof v === 'string') return new Date(v);
  if (v && typeof v === 'object') {
    const s = (v as Record<string, unknown>)._seconds ?? (v as Record<string, unknown>).seconds;
    if (typeof s === 'number') return new Date(s * 1000);
  }
  return new Date(NaN);
}

function formatDate(v: unknown): string {
  const d = toDate(v);
  if (isNaN(d.getTime())) return '—';
  return `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}.${d.getFullYear()}`;
}

function formatTime(v: unknown): string {
  const d = toDate(v);
  if (isNaN(d.getTime())) return '—';
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
}

export default function MovementsPage() {
  const [dirFilter, setDirFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('all');
  const { movements, loading, source } = useStockMovements({
    direction: dirFilter !== 'all' ? dirFilter : undefined,
    category: catFilter !== 'all' ? catFilter : undefined,
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <h1 className="font-display text-2xl font-bold text-soil-900">Ruchy magazynowe</h1>
        <DataSourceBadge source={source} loading={loading} />
      </div>

      {/* Section Navigation */}
      <InventoryNav />

      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-12 rounded-xl bg-soil-100" />
          <div className="h-96 rounded-xl bg-soil-100" />
        </div>
      ) : (
        <>
          {/* Filters */}
          <div className="flex items-center gap-3">
            <select
              value={dirFilter}
              onChange={(e) => setDirFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none"
            >
              <option value="all">Wszystkie kierunki</option>
              <option value="in">Przyjecia</option>
              <option value="out">Wydania</option>
            </select>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none"
            >
              <option value="all">Wszystkie kategorie</option>
              {Object.entries(categoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <div className="flex-1" />
            <span className="font-body text-sm text-soil-400">{movements.length} ruchow</span>
          </div>

          {/* Table */}
          <Card className="animate-fade-in-up" padding="none">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-soil-100">
                    <th className="text-left px-5 py-3 font-body font-medium text-soil-400 text-xs">Data</th>
                    <th className="text-left px-3 py-3 font-body font-medium text-soil-400 text-xs">Produkt</th>
                    <th className="text-center px-3 py-3 font-body font-medium text-soil-400 text-xs">Kierunek</th>
                    <th className="text-right px-3 py-3 font-body font-medium text-soil-400 text-xs">Ilosc</th>
                    <th className="text-right px-3 py-3 font-body font-medium text-soil-400 text-xs">Wartosc</th>
                    <th className="text-left px-3 py-3 font-body font-medium text-soil-400 text-xs">Typ</th>
                    <th className="text-left px-3 py-3 font-body font-medium text-soil-400 text-xs">Uwagi</th>
                    <th className="text-left px-5 py-3 font-body font-medium text-soil-400 text-xs">Wykonawca</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((mov) => {
                    const dir = directionConfig[mov.direction];
                    return (
                      <tr key={mov.id} className="border-b border-soil-50 hover:bg-soil-50/50 transition-colors">
                        <td className="px-5 py-3 font-body text-sm text-soil-900 whitespace-nowrap">
                          {formatDate(mov.created_at)} <span className="text-soil-400">{formatTime(mov.created_at)}</span>
                        </td>
                        <td className="px-3 py-3">
                          <span className="font-body text-sm font-medium text-soil-900">{mov.product_name}</span>
                          <span className="ml-2"><Badge variant="neutral" size="sm">{categoryLabels[mov.category] || mov.category}</Badge></span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <Badge variant={dir.variant} size="sm">{dir.arrow} {dir.label}</Badge>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-sm text-soil-900 tabular-nums">{mov.quantity} {mov.unit}</td>
                        <td className="px-3 py-3 text-right font-mono text-sm text-soil-900 tabular-nums">
                          {(mov.quantity * mov.unit_cost).toLocaleString('pl-PL')} zl
                        </td>
                        <td className="px-3 py-3 font-body text-sm text-soil-500">{sourceLabels[mov.source_type] || mov.source_type}</td>
                        <td className="px-3 py-3 font-body text-sm text-soil-500 max-w-[200px] truncate">
                          {mov.notes || mov.field_name || '—'}
                        </td>
                        <td className="px-5 py-3 font-body text-xs text-soil-500">{mov.created_by}</td>
                      </tr>
                    );
                  })}
                  {movements.length === 0 && (
                    <tr><td colSpan={8} className="px-5 py-8 text-center text-soil-400 font-body text-sm">Brak ruchow dla wybranych filtrow</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
