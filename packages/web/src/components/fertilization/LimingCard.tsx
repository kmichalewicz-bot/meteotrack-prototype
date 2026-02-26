'use client';

interface LimingCardProps {
  liming: { need: string; displayName: string; doseCaOTonPerHa: number };
}

const LIMING_COLORS: Record<string, string> = {
  konieczne: 'text-red-600 bg-red-50',
  potrzebne: 'text-orange-600 bg-orange-50',
  wskazane: 'text-yellow-600 bg-yellow-50',
  ograniczone: 'text-green-600 bg-green-50',
  zbedne: 'text-green-600 bg-green-50',
};

export function LimingCard({ liming }: LimingCardProps) {
  const colorClass = LIMING_COLORS[liming.need] ?? 'text-soil-600 bg-soil-50';
  return (
    <div className={`rounded-xl border p-4 ${colorClass}`}>
      <div className="flex items-center gap-3">
        <div className="text-2xl">💧</div>
        <div>
          <div className="text-xs opacity-70">Potrzeby wapnowania</div>
          <div className="text-lg font-bold">{liming.displayName}</div>
          {liming.doseCaOTonPerHa > 0 && (
            <div className="text-sm">{liming.doseCaOTonPerHa.toFixed(1)} t CaO/ha</div>
          )}
        </div>
      </div>
    </div>
  );
}
