'use client';

import { useState } from 'react';
import type { FieldPartition, MockField } from '@/lib/mock-data/types';

interface SplitPreviewPanelProps {
  field: MockField & { farm_id: string };
  season: string;
  polygons: GeoJSON.Polygon[];
  areas: number[];
  onConfirm: (partitions: Omit<FieldPartition, 'id'>[]) => void;
  onCancel: () => void;
}

export function SplitPreviewPanel({
  field,
  season,
  polygons,
  areas,
  onConfirm,
  onCancel,
}: SplitPreviewPanelProps) {
  // Editable partition names
  const [names, setNames] = useState(() =>
    polygons.map((_, i) => `${field.name} — ${String.fromCharCode(65 + i)}`),
  );

  const handleNameChange = (idx: number, value: string) => {
    setNames((prev) => {
      const next = [...prev];
      next[idx] = value;
      return next;
    });
  };

  const handleConfirm = () => {
    const partitions: Omit<FieldPartition, 'id'>[] = polygons.map((polygon, i) => ({
      field_id: field.id,
      season,
      label: String.fromCharCode(65 + i),
      displayName: names[i] || `${field.name} — ${String.fromCharCode(65 + i)}`,
      areaHectares: areas[i],
      boundary: polygon as { type: 'Polygon'; coordinates: number[][][] },
      centroid: null,
      sortOrder: i,
    }));
    onConfirm(partitions);
  };

  const totalArea = areas.reduce((sum, a) => sum + a, 0);

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold text-soil-900 font-body">
          Podglad podzialu: {field.name}
        </h3>
        <p className="text-sm text-soil-500 font-body mt-1">
          Pole zostanie podzielone na {polygons.length} czesci. Laczna powierzchnia: {totalArea.toFixed(2)} ha
        </p>
      </div>

      <div className="space-y-2">
        {polygons.map((_, i) => {
          const label = String.fromCharCode(65 + i);
          const colors = ['#6AB06A', '#D4A76A', '#E8B960', '#C7956D', '#8B9DC3', '#D4869C', '#7FB5B0', '#C9A96E'];
          const color = colors[i % colors.length];

          return (
            <div key={i} className="flex items-center gap-3 p-3 border border-soil-200 rounded-card bg-white">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold font-body shrink-0"
                style={{ backgroundColor: color }}
              >
                {label}
              </div>
              <div className="flex-1 min-w-0">
                <input
                  type="text"
                  value={names[i]}
                  onChange={(e) => handleNameChange(i, e.target.value)}
                  className="w-full px-2 py-1.5 text-sm font-body text-soil-900 border border-soil-200 rounded-input focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none"
                />
              </div>
              <div className="text-sm font-mono text-soil-600 whitespace-nowrap">
                {areas[i].toFixed(2)} ha
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleConfirm}
          className="px-5 py-2.5 bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold text-sm rounded-button transition-colors font-body"
        >
          Zatwierdz podzial
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2.5 border border-soil-200 text-soil-600 hover:bg-soil-50 text-sm font-medium rounded-button transition-colors font-body"
        >
          Anuluj
        </button>
      </div>
    </div>
  );
}
