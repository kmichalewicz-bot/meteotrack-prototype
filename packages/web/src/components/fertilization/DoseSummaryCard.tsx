'use client';

interface DoseSummaryCardProps {
  summary: { P2O5: number; K2O: number; MgO: number; CaO: number };
}

export function DoseSummaryCard({ summary }: DoseSummaryCardProps) {
  const nutrients = [
    { label: 'P\u2082O\u2085', value: summary.P2O5, color: 'bg-orange-50 text-orange-700' },
    { label: 'K\u2082O', value: summary.K2O, color: 'bg-purple-50 text-purple-700' },
    { label: 'MgO', value: summary.MgO, color: 'bg-teal-50 text-teal-700' },
    ...(summary.CaO > 0 ? [{ label: 'CaO', value: summary.CaO, color: 'bg-amber-50 text-amber-700' }] : []),
  ];

  return (
    <div className="rounded-xl border border-soil-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-soil-900 mb-1">Dawki nawożenia</h3>
      <p className="text-xs text-soil-500 mb-3">Średnia z próbek [kg/ha]</p>
      <div className="grid grid-cols-4 gap-2">
        {nutrients.map((n) => (
          <div key={n.label} className={`rounded-lg p-3 text-center ${n.color}`}>
            <div className="text-xs font-medium opacity-70">{n.label}</div>
            <div className="text-2xl font-bold">{Math.round(n.value)}</div>
            <div className="text-[10px] opacity-60">kg/ha</div>
          </div>
        ))}
      </div>
    </div>
  );
}
