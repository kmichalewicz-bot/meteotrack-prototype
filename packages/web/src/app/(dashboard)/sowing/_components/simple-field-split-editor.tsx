'use client';

import { useState, useMemo } from 'react';
import { splitPolygonVertically } from '../_lib/split-polygon';

interface SplitResult {
  polygons: GeoJSON.Polygon[];
  areas: number[];
}

interface SimpleFieldSplitEditorProps {
  fieldBoundary: GeoJSON.Polygon;
  fieldName: string;
  fieldAreaHa: number;
  onSplitComplete: (result: SplitResult) => void;
  onCancel: () => void;
}

const PARTITION_COLORS = ['#4A7C59', '#8B6914', '#5B7FA5', '#9B5C6F'];
const PARTITION_LABELS = ['A', 'B', 'C', 'D'];

export function SimpleFieldSplitEditor({
  fieldBoundary,
  fieldName,
  fieldAreaHa,
  onSplitComplete,
  onCancel,
}: SimpleFieldSplitEditorProps) {
  const [partitionCount, setPartitionCount] = useState(2);
  const [percentages, setPercentages] = useState<number[]>([50, 50]);

  // When partition count changes, reset to equal distribution
  const handleCountChange = (count: number) => {
    setPartitionCount(count);
    const equal = Math.round(100 / count);
    const pcts = Array(count).fill(equal);
    // Adjust last to sum to exactly 100
    pcts[pcts.length - 1] = 100 - equal * (count - 1);
    setPercentages(pcts);
  };

  const handlePercentageChange = (index: number, value: number) => {
    const clamped = Math.max(5, Math.min(95, value));
    const newPcts = [...percentages];
    const diff = clamped - newPcts[index];
    newPcts[index] = clamped;

    // Distribute the difference to other partitions proportionally
    const others = newPcts.filter((_, i) => i !== index);
    const othersSum = others.reduce((s, v) => s + v, 0);
    if (othersSum > 0) {
      for (let i = 0; i < newPcts.length; i++) {
        if (i !== index) {
          newPcts[i] = Math.max(5, Math.round(newPcts[i] - diff * (newPcts[i] / othersSum)));
        }
      }
    }

    // Ensure sum is exactly 100
    const sum = newPcts.reduce((s, v) => s + v, 0);
    if (sum !== 100) {
      const lastOther = newPcts.findIndex((_, i) => i !== index);
      newPcts[lastOther] += 100 - sum;
    }

    setPercentages(newPcts);
  };

  const partitionAreas = useMemo(
    () => percentages.map((p) => Math.round(fieldAreaHa * p) / 100),
    [percentages, fieldAreaHa],
  );

  const handleConfirm = () => {
    const fractions = percentages.map((p) => p / 100);
    const result = splitPolygonVertically(fieldBoundary, fractions);
    onSplitComplete(result);
  };

  return (
    <div className="p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-base font-heading font-bold text-soil-900">Podziel pole</h3>
          <p className="text-sm font-body text-soil-500 mt-0.5">
            {fieldName} &middot; {fieldAreaHa.toFixed(1)} ha
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="p-2 rounded-lg text-soil-400 hover:text-soil-600 hover:bg-soil-50 transition-colors"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Partition count selector */}
      <div className="mb-5">
        <label className="block text-xs font-body font-semibold text-soil-600 uppercase tracking-wider mb-2">
          Liczba czesci
        </label>
        <div className="flex gap-2">
          {[2, 3, 4].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleCountChange(n)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-body font-semibold transition-colors ${
                partitionCount === n
                  ? 'bg-field-600 text-white shadow-sm'
                  : 'bg-soil-50 text-soil-600 hover:bg-soil-100 border border-soil-200'
              }`}
            >
              {n} czesci
            </button>
          ))}
        </div>
      </div>

      {/* Visual preview bar */}
      <div className="mb-4">
        <div className="flex rounded-lg overflow-hidden h-10 border border-soil-200">
          {percentages.slice(0, partitionCount).map((pct, i) => (
            <div
              key={i}
              className="flex items-center justify-center text-white text-xs font-mono font-bold transition-all"
              style={{ width: `${pct}%`, backgroundColor: PARTITION_COLORS[i], minWidth: '2rem' }}
            >
              {PARTITION_LABELS[i]}
            </div>
          ))}
        </div>
      </div>

      {/* Sliders for each partition */}
      <div className="space-y-3 mb-5">
        {percentages.slice(0, partitionCount).map((pct, i) => (
          <div key={i} className="flex items-center gap-3">
            <span
              className="inline-flex items-center justify-center w-7 h-7 rounded-full text-white text-xs font-bold font-mono shrink-0"
              style={{ backgroundColor: PARTITION_COLORS[i] }}
            >
              {PARTITION_LABELS[i]}
            </span>
            <input
              type="range"
              min={5}
              max={95}
              value={pct}
              onChange={(e) => handlePercentageChange(i, Number(e.target.value))}
              className="flex-1 accent-field-600"
            />
            <span className="text-sm font-mono text-soil-700 w-16 text-right">
              {partitionAreas[i].toFixed(1)} ha
            </span>
            <span className="text-xs font-mono text-soil-400 w-10 text-right">
              {pct}%
            </span>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 text-sm font-body text-soil-600 border border-soil-200 rounded-button hover:bg-soil-50 transition-colors"
        >
          Anuluj
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          className="px-5 py-2.5 text-sm font-body font-semibold text-white bg-field-600 rounded-button hover:bg-field-700 transition-colors shadow-sm"
        >
          Zatwierdz podzial
        </button>
      </div>
    </div>
  );
}
