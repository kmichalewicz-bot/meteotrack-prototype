'use client';

function fmtPLN(v: number): string {
  return v.toLocaleString('pl-PL', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

export interface QuoteStats {
  totalQuotes: number;
  acceptedCount: number;
  acceptanceRate: number;
  totalAcceptedValue: number;
}

interface QuoteKpiCardsProps {
  stats: QuoteStats;
}

export function QuoteKpiCards({ stats }: QuoteKpiCardsProps) {
  const avgValue = stats.acceptedCount > 0
    ? stats.totalAcceptedValue / stats.acceptedCount
    : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <KpiCard label="Oferty lacznie" value={String(stats.totalQuotes)} />
      <KpiCard
        label="Wskaznik akceptacji"
        value={`${Math.round(stats.acceptanceRate)}%`}
        valueColor={stats.acceptanceRate >= 50 ? 'text-green-600' : stats.acceptanceRate >= 30 ? 'text-yellow-600' : 'text-red-600'}
      />
      <KpiCard label="Sr. wartosc oferty" value={`${fmtPLN(avgValue)} PLN`} />
      <KpiCard label="Wartosc akceptowanych" value={`${fmtPLN(stats.totalAcceptedValue)} PLN`} valueColor="text-field-600" />
    </div>
  );
}

function KpiCard({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-5">
      <p className="text-xs text-soil-500 font-body uppercase tracking-wider">{label}</p>
      <p className={`font-mono text-2xl font-bold mt-1 ${valueColor ?? 'text-soil-800'}`}>{value}</p>
    </div>
  );
}
