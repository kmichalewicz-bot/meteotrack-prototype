'use client';

import { useState, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Badge } from '@/components/ui/badge';
import { InventoryNav } from '@/components/inventory/inventory-nav';
import { DataSourceBadge } from '@/components/inventory/data-source-badge';
import { useInventoryDashboard } from '@/lib/use-inventory-api';
import { callSeedInventoryData } from '@/lib/firebase-callable';

const categoryIcons: Record<string, React.ReactNode> = {
  seed: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M9 2C6 5 4 9 4 12c0 2 1.5 4 3.5 4h3c2 0 3.5-2 3.5-4 0-3-2-7-5-10z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>,
  fertilizer: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="3" y="5" width="12" height="10" rx="2" stroke="currentColor" strokeWidth="1.3" /><path d="M6 5V3h6v2" stroke="currentColor" strokeWidth="1.3" /></svg>,
  pesticide: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M7 2h4v4l2 8H5l2-8V2z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>,
  fuel: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="3" y="4" width="8" height="11" rx="1" stroke="currentColor" strokeWidth="1.3" /><path d="M11 7h2l2 2v5h-2" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>,
  spare_parts: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="3" stroke="currentColor" strokeWidth="1.3" /><path d="M9 2v2M9 14v2M2 9h2M14 9h2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
  other: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="3" y="3" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.3" /><path d="M7 7h4M7 11h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
};

const directionConfig = {
  in: { label: 'Przyjecie', variant: 'success' as const, arrow: '+' },
  out: { label: 'Wydanie', variant: 'error' as const, arrow: '-' },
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

export default function InventoryDashboardPage() {
  const { data, loading, source, refetch } = useInventoryDashboard();
  const { items, recentMovements, categorySummaries, alerts } = data;
  const [seeding, setSeeding] = useState(false);

  const totalValue = items.reduce((s, i) => s + (typeof i.total_value === 'number' ? i.total_value : 0), 0);
  const totalItems = items.length;
  const lowStockCount = categorySummaries.reduce((s, c) => s + (typeof c.low_stock_count === 'number' ? c.low_stock_count : 0), 0);

  const handleSeed = useCallback(async () => {
    setSeeding(true);
    try {
      await callSeedInventoryData({ farm_id: 'farm-001' });
      await refetch();
    } catch (err) {
      console.error('Seed failed:', err);
    } finally {
      setSeeding(false);
    }
  }, [refetch]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <h1 className="font-display text-2xl font-bold text-soil-900">Magazyn</h1>
        <DataSourceBadge source={source} loading={loading} />
      </div>

      {/* Seed demo data */}
      <div className="flex justify-end">
        <button
          onClick={handleSeed}
          disabled={seeding}
          className="px-4 py-1.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50 transition-colors"
        >
          {seeding ? 'Wczytywanie...' : 'Wczytaj dane demo'}
        </button>
      </div>

      {/* Section Navigation */}
      <InventoryNav />

      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-28 rounded-xl bg-soil-100" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 h-64 rounded-xl bg-soil-100" />
            <div className="lg:col-span-2 h-64 rounded-xl bg-soil-100" />
          </div>
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Wartosc magazynu" value={Math.round(totalValue).toLocaleString('pl-PL')} unit="PLN" />
            <StatCard label="Pozycji" value={String(totalItems)} unit="produktow" />
            <StatCard label="Niskie stany" value={String(lowStockCount)} unit={lowStockCount > 0 ? 'wymaga uwagi' : 'OK'} />
            <StatCard label="Kategorie" value={String(categorySummaries.length)} unit="aktywnych" />
          </div>

          {/* Alerts */}
          {alerts.length > 0 && (
            <div className="space-y-2">
              {alerts.map((alert) => (
                <div key={alert.id} className={`flex items-center gap-3 px-4 py-3 rounded-lg border ${alert.severity === 'critical' ? 'bg-red-50 border-red-200' : 'bg-harvest-50 border-harvest-200'}`}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className={alert.severity === 'critical' ? 'text-red-500' : 'text-harvest-600'}>
                    <path d="M8 1L1 14H15L8 1Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                    <path d="M8 6V9M8 11V11.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                  </svg>
                  <div className="flex-1">
                    <span className="font-body text-sm font-medium text-soil-900">{alert.title}</span>
                    <span className="text-soil-500 text-sm ml-2">{alert.description}</span>
                  </div>
                  <Badge variant={alert.severity === 'critical' ? 'error' : 'warning'} size="sm">
                    {alert.severity === 'critical' ? 'Krytyczny' : 'Uwaga'}
                  </Badge>
                </div>
              ))}
            </div>
          )}

          {/* Category summaries + Recent movements */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Categories */}
            <div className="lg:col-span-1">
              <Card className="animate-fade-in-up" padding="none">
                <div className="p-5 pb-3">
                  <h3 className="font-display text-base font-bold text-soil-900">Kategorie</h3>
                </div>
                <div className="divide-y divide-soil-50">
                  {categorySummaries.map((cat) => (
                    <div key={cat.category} className="flex items-center gap-3 px-5 py-3 hover:bg-soil-50/50 transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-soil-50 flex items-center justify-center text-soil-500">
                        {categoryIcons[cat.category]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-body text-sm font-medium text-soil-900">{cat.label}</p>
                        <p className="font-body text-xs text-soil-400">{cat.item_count} pozycji</p>
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-sm font-semibold text-soil-900 tabular-nums">
                          {Math.round(cat.total_value).toLocaleString('pl-PL')}
                        </span>
                        <span className="text-xs text-soil-400 ml-1">PLN</span>
                        {cat.low_stock_count > 0 && (
                          <p className="font-body text-xs text-red-500">{cat.low_stock_count} niski stan</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Recent movements */}
            <div className="lg:col-span-2">
              <Card className="animate-fade-in-up" padding="none">
                <div className="p-5 pb-3">
                  <h3 className="font-display text-base font-bold text-soil-900">Ostatnie ruchy</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-soil-100">
                        <th className="text-left px-5 py-2.5 font-body font-medium text-soil-400 text-xs">Produkt</th>
                        <th className="text-center px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Kierunek</th>
                        <th className="text-right px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Ilosc</th>
                        <th className="text-left px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Zrodlo</th>
                        <th className="text-left px-5 py-2.5 font-body font-medium text-soil-400 text-xs">Data</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentMovements.map((mov) => {
                        const dir = directionConfig[mov.direction];
                        return (
                          <tr key={mov.id} className="border-b border-soil-50 hover:bg-soil-50/50 transition-colors">
                            <td className="px-5 py-3 font-body text-sm text-soil-900">{mov.product_name}</td>
                            <td className="px-3 py-3 text-center">
                              <Badge variant={dir.variant} size="sm">{dir.arrow} {dir.label}</Badge>
                            </td>
                            <td className="px-3 py-3 text-right font-mono text-sm text-soil-900 tabular-nums">
                              {mov.quantity} {mov.unit}
                            </td>
                            <td className="px-3 py-3 font-body text-sm text-soil-500">{mov.notes || mov.source_type}</td>
                            <td className="px-5 py-3 font-body text-sm text-soil-400">{formatDate(mov.created_at)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
