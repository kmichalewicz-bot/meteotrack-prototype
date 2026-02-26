'use client';

import { StatCard } from '@/components/ui/stat-card';
import { TreatmentsNav } from '@/components/treatments/treatments-nav';
import { DataSourceBadge } from '@/components/inventory/data-source-badge';
import { useTreatmentDashboard } from '@/lib/use-treatments-api';
import Link from 'next/link';

const SprayIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M16 4L20 8L9 19H5V15L16 4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M5 22H19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const MoneyIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
    <path d="M12 7V17M9 9.5C9 8.67 10.34 8 12 8C13.66 8 15 8.67 15 9.5C15 10.33 13.66 11 12 11C10.34 11 9 11.67 9 12.5C9 13.33 10.34 14 12 14C13.66 14 15 14.67 15 15.5C15 16.33 13.66 17 12 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const AreaIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M3 9H21M3 15H21M9 3V21M15 3V21" stroke="currentColor" strokeWidth="1" strokeOpacity="0.3" />
  </svg>
);

const statusColorMap: Record<string, string> = {
  completed: 'bg-field-100 text-field-700',
  planned: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-harvest-100 text-harvest-700',
  draft: 'bg-soil-100 text-soil-600',
  cancelled: 'bg-red-100 text-red-700',
};

const statusLabelMap: Record<string, string> = {
  completed: 'Wykonany',
  planned: 'Zaplanowany',
  in_progress: 'W trakcie',
  draft: 'Szkic',
  cancelled: 'Anulowany',
};

export default function TreatmentsPage() {
  const { data, loading, source } = useTreatmentDashboard();
  const { treatments, statusSummary, totalCost, totalAreaHa } = data;

  const completedCount = statusSummary.find((s) => s.status === 'completed')?.count ?? 0;
  const plannedCount = statusSummary.find((s) => s.status === 'planned')?.count ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-soil-900">Zabiegi</h1>
            <p className="font-body text-sm text-soil-500 mt-1">
              {treatments.length} zabiegow w sezonie &middot; {totalAreaHa.toFixed(1)} ha powierzchni
            </p>
          </div>
          <DataSourceBadge source={source} loading={loading} />
        </div>
        <Link
          href="/treatments/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-field-700 text-white rounded-lg text-sm font-body font-medium hover:bg-field-800 transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          Nowy zabieg
        </Link>
      </div>

      {/* Nav */}
      <TreatmentsNav />

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Zabiegow wykonano"
          value={String(completedCount)}
          icon={<SprayIcon />}
        />
        <StatCard
          label="Zaplanowanych"
          value={String(plannedCount)}
          unit="oczekuje"
        />
        <StatCard
          label="Koszt zabiegow"
          value={totalCost.toLocaleString('pl-PL')}
          unit="PLN"
          icon={<MoneyIcon />}
        />
        <StatCard
          label="Powierzchnia"
          value={totalAreaHa.toFixed(1)}
          unit="ha"
          icon={<AreaIcon />}
        />
      </div>

      {/* Treatments table */}
      {treatments.length > 0 ? (
        <div className="bg-white rounded-xl border border-soil-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-soil-100">
            <h2 className="font-display text-lg font-semibold text-soil-900">Ostatnie zabiegi</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-soil-100 text-left">
                  <th className="px-5 py-3 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Data</th>
                  <th className="px-5 py-3 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Typ</th>
                  <th className="px-5 py-3 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Pola</th>
                  <th className="px-5 py-3 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Produkty</th>
                  <th className="px-5 py-3 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Koszt/ha</th>
                  <th className="px-5 py-3 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Status</th>
                </tr>
              </thead>
              <tbody>
                {treatments.map((t) => (
                  <tr key={t.id} className="border-b border-soil-50 hover:bg-soil-50/50 transition-colors">
                    <td className="px-5 py-3.5 text-sm font-mono text-soil-700">
                      {t.planned_date ? new Date(t.planned_date).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' }) : '-'}
                    </td>
                    <td className="px-5 py-3.5 text-sm font-body text-soil-800">{t.treatment_type_name}</td>
                    <td className="px-5 py-3.5 text-sm font-body text-soil-600">{t.field_names.join(', ')}</td>
                    <td className="px-5 py-3.5 text-sm font-body text-soil-600">
                      {t.products.length > 0 ? t.products.map((p: { product_name: string }) => p.product_name).join(', ') : '-'}
                    </td>
                    <td className="px-5 py-3.5 text-sm font-mono text-soil-700">
                      {t.cost_per_ha > 0 ? `${t.cost_per_ha.toFixed(0)} PLN` : '-'}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusColorMap[t.status] ?? 'bg-soil-100 text-soil-600'}`}>
                        {statusLabelMap[t.status] ?? t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-soil-200 p-12 text-center">
          <p className="text-soil-500 font-body">Brak zabiegow w tym sezonie. Dodaj pierwszy zabieg.</p>
        </div>
      )}
    </div>
  );
}
