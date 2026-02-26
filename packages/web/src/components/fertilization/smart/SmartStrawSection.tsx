'use client';

import { Card } from '@/components/ui/card';
import { STRAW_TYPES, STRAW_PREDECESSORS, calculateStrawCredit } from '@meteotrack/ctx-precision-ag-smart';

interface SmartStrawSectionProps {
  cropId: string;
  strawType: string;
  onStrawTypeChange: (type: string) => void;
  strawAmount: number;
  onStrawAmountChange: (amount: number) => void;
}

export function SmartStrawSection({
  cropId,
  strawType,
  onStrawTypeChange,
  strawAmount,
  onStrawAmountChange,
}: SmartStrawSectionProps) {
  const predecessors = STRAW_PREDECESSORS[cropId] ?? [];
  const credit = calculateStrawCredit(strawType, strawAmount);
  const activeTypes = STRAW_TYPES.filter(t => t.id !== 'none');

  return (
    <Card className="p-4 space-y-3">
      <h3 className="text-sm font-semibold text-soil-900">Resztki pozniwne</h3>

      {predecessors.length > 0 && (
        <p className="text-xs text-field-600 font-medium">
          Typowy przedplon: {predecessors.map(id => {
            const t = STRAW_TYPES.find(s => s.id === id);
            return t?.name ?? id;
          }).join(', ')}
        </p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <button
          onClick={() => { onStrawTypeChange('none'); onStrawAmountChange(0); }}
          className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
            strawType === 'none'
              ? 'bg-stone-700 text-white border-stone-700'
              : 'bg-white text-soil-700 border-soil-200 hover:bg-soil-50'
          }`}
        >
          Brak
        </button>
        {activeTypes.map(t => (
          <button
            key={t.id}
            onClick={() => onStrawTypeChange(t.id)}
            className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
              strawType === t.id
                ? 'bg-stone-700 text-white border-stone-700'
                : 'bg-white text-soil-700 border-soil-200 hover:bg-soil-50'
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>

      {strawType !== 'none' && (
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-soil-500 uppercase tracking-wider">
            Ilosc (t/ha)
          </label>
          <input
            type="range"
            min={0}
            max={15}
            step={0.5}
            value={strawAmount}
            onChange={(e) => onStrawAmountChange(Number(e.target.value))}
            className="w-full accent-stone-600"
          />
          <div className="flex justify-between text-xs">
            <span className="text-soil-400">0</span>
            <span className="font-mono font-bold text-stone-700">{strawAmount} t/ha</span>
            <span className="text-soil-400">15</span>
          </div>

          {strawAmount > 0 && (
            <div className="rounded-lg bg-field-50 border border-field-200 px-3 py-2 text-xs text-field-700">
              Odliczone: P₂O₅ = {credit.P.toFixed(1)} kg/ha &middot; K₂O = {credit.K.toFixed(1)} kg/ha
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
