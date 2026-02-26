'use client';

import { Card } from '@/components/ui/card';
import { ORGANIC_FERTILIZERS, calculateOrganicCredit, type OrganicFertilizerDef } from '@meteotrack/ctx-precision-ag-smart';

interface SmartOrganicSectionProps {
  selectedFertId: string | null;
  onFertChange: (id: string | null) => void;
  dose: number;
  onDoseChange: (d: number) => void;
  year: 1 | 2 | 3;
  onYearChange: (y: 1 | 2 | 3) => void;
}

export function SmartOrganicSection({
  selectedFertId,
  onFertChange,
  dose,
  onDoseChange,
  year,
  onYearChange,
}: SmartOrganicSectionProps) {
  const selectedFert = ORGANIC_FERTILIZERS.find(f => f.id === selectedFertId) ?? null;
  const credit = selectedFert && dose > 0
    ? calculateOrganicCredit(selectedFert, dose, year)
    : null;

  return (
    <Card className="p-4 space-y-3">
      <h3 className="text-sm font-semibold text-soil-900">Nawozy naturalne</h3>

      {/* No organic button */}
      <button
        onClick={() => { onFertChange(null); onDoseChange(0); }}
        className={`w-full px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
          !selectedFertId
            ? 'bg-stone-700 text-white border-stone-700'
            : 'bg-white text-soil-700 border-soil-200 hover:bg-soil-50'
        }`}
      >
        Bez nawozow naturalnych
      </button>

      <div className="space-y-1">
        {ORGANIC_FERTILIZERS.map(f => (
          <button
            key={f.id}
            onClick={() => onFertChange(f.id)}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-colors ${
              selectedFertId === f.id
                ? 'bg-stone-700 text-white border-stone-700'
                : 'bg-white text-soil-700 border-soil-200 hover:bg-soil-50'
            }`}
          >
            <span className="font-semibold">{f.name}</span>
            <span className="ml-2 opacity-70">
              N:{f.N} P:{f.P} K:{f.K} kg/{f.unit}
            </span>
          </button>
        ))}
      </div>

      {selectedFert && (
        <div className="space-y-3">
          {/* Dose */}
          <div>
            <label className="block text-xs font-semibold text-soil-500 uppercase tracking-wider mb-1">
              Dawka ({selectedFert.unit}/ha)
            </label>
            <input
              type="range"
              min={0}
              max={selectedFert.unit === 't' ? 60 : 80}
              step={1}
              value={dose}
              onChange={(e) => onDoseChange(Number(e.target.value))}
              className="w-full accent-stone-600"
            />
            <div className="text-right font-mono font-bold text-stone-700 text-sm">
              {dose} {selectedFert.unit}/ha
            </div>
          </div>

          {/* Year selector */}
          <div className="flex gap-2">
            {([1, 2, 3] as const).map(y => (
              <button
                key={y}
                onClick={() => onYearChange(y)}
                className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  year === y
                    ? 'bg-stone-700 text-white border-stone-700'
                    : 'bg-white text-soil-700 border-soil-200 hover:bg-soil-50'
                }`}
              >
                {y}. rok
              </button>
            ))}
          </div>

          {/* Credit display */}
          {credit && dose > 0 && (
            <div className="rounded-lg bg-field-50 border border-field-200 px-3 py-2 text-xs text-field-700">
              <div className="font-semibold mb-1">Dostepne w {year}. roku:</div>
              <div className="grid grid-cols-5 gap-1">
                {(['N', 'P', 'K', 'Mg', 'S'] as const).map(n => (
                  <div key={n} className="text-center">
                    <div className="opacity-70">{n === 'P' ? 'P₂O₅' : n === 'K' ? 'K₂O' : n}</div>
                    <div className="font-mono font-bold">{credit[n].toFixed(1)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
