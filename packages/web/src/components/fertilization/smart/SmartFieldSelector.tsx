'use client';

import { useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';

interface FieldInfo {
  id: string;
  name: string;
  area_ha: number;
  crop: string;
  previous_crop: string;
  hasSoilData: boolean;
}

interface SmartFieldSelectorProps {
  fields: FieldInfo[];
  selectedIds: string[];
  onToggle: (fieldId: string) => void;
}

export function SmartFieldSelector({ fields, selectedIds, onToggle }: SmartFieldSelectorProps) {
  const [filter, setFilter] = useState('');

  const filtered = useMemo(() => {
    if (!filter.trim()) return fields;
    const q = filter.toLowerCase();
    return fields.filter(
      f => f.name.toLowerCase().includes(q) || f.crop.toLowerCase().includes(q),
    );
  }, [fields, filter]);

  // Unique crops for quick filter chips
  const cropNames = useMemo(() => {
    const names = new Set(fields.map(f => f.crop));
    return Array.from(names).sort();
  }, [fields]);

  return (
    <Card className="p-4 space-y-3">
      <h2 className="font-display text-lg font-bold text-soil-900">Wybierz pola</h2>

      {/* Search + crop chips */}
      <div className="space-y-2">
        <input
          type="text"
          placeholder="Szukaj po nazwie lub uprawie..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-full rounded-lg border border-soil-200 px-3 py-2 text-sm font-body text-soil-800 focus:ring-2 focus:ring-field-500 focus:border-transparent"
        />
        <div className="flex flex-wrap gap-1">
          {cropNames.map(crop => (
            <button
              key={crop}
              onClick={() => setFilter(prev => prev === crop ? '' : crop)}
              className={`px-2 py-0.5 rounded-full text-[10px] font-medium border transition-colors ${
                filter === crop
                  ? 'bg-field-600 text-white border-field-600'
                  : 'bg-white text-soil-500 border-soil-200 hover:bg-soil-50'
              }`}
            >
              {crop}
            </button>
          ))}
        </div>
      </div>

      {/* Field list */}
      <div className="space-y-1 max-h-80 overflow-y-auto">
        {filtered.map(f => {
          const checked = selectedIds.includes(f.id);
          return (
            <label
              key={f.id}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border cursor-pointer transition-colors ${
                checked
                  ? 'bg-field-50 border-field-300'
                  : 'bg-white border-soil-100 hover:bg-soil-50'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(f.id)}
                className="w-4 h-4 rounded border-soil-300 text-field-600 focus:ring-field-500"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-soil-800 truncate">{f.name}</span>
                  <span className="text-[10px] text-soil-400">{f.area_ha} ha</span>
                </div>
                <div className="text-xs text-soil-500">
                  <span className="font-medium">{f.crop}</span>
                  <span className="mx-1 opacity-40">←</span>
                  <span className="opacity-60">{f.previous_crop}</span>
                </div>
              </div>
              {!f.hasSoilData && (
                <span className="text-[9px] text-amber-500 font-medium whitespace-nowrap">brak analiz</span>
              )}
              {f.hasSoilData && (
                <span className="text-[9px] text-field-600 font-medium whitespace-nowrap">✓ dane</span>
              )}
            </label>
          );
        })}
      </div>

      {selectedIds.length > 0 && (
        <div className="text-xs text-field-600 font-medium pt-1">
          Wybrano {selectedIds.length} {selectedIds.length === 1 ? 'pole' : selectedIds.length < 5 ? 'pola' : 'pol'}
        </div>
      )}
    </Card>
  );
}
