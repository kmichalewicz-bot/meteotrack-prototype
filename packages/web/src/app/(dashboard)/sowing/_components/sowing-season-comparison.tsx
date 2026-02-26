'use client';

import { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { prevSeason, getFieldCropForSeason } from '@/lib/mock-data/crop-rotation-utils';
import type { CropRotationEntry, CropGroup, MockField } from '@/lib/mock-data/types';

const GROUP_COLORS: Record<CropGroup, string> = {
  cereals: '#D4A76A',
  oilseeds: '#E8B960',
  root_crops: '#C7956D',
  legumes: '#6AB06A',
  grasses: '#4E9A4E',
  other: '#B5A08E',
};

const GROUP_LABELS: Record<CropGroup, string> = {
  cereals: 'Zboza',
  oilseeds: 'Oleiste',
  root_crops: 'Okopowe',
  legumes: 'Straczkowe',
  grasses: 'Trawy',
  other: 'Inne',
};

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

interface SeasonAreaBreakdown {
  byCrop: Map<string, number>;
  byGroup: Map<CropGroup, number>;
  totalHa: number;
}

function computeSeasonAreaBreakdown(
  fields: (MockField & { farm_id: string })[],
  rotations: CropRotationEntry[],
  season: string,
): SeasonAreaBreakdown {
  const byCrop = new Map<string, number>();
  const byGroup = new Map<CropGroup, number>();
  let totalHa = 0;

  for (const field of fields) {
    const entry = getFieldCropForSeason(rotations, field.id, season);
    if (!entry) continue;
    totalHa += field.area_ha;
    byCrop.set(entry.crop, (byCrop.get(entry.crop) ?? 0) + field.area_ha);
    byGroup.set(entry.cropGroup, (byGroup.get(entry.cropGroup) ?? 0) + field.area_ha);
  }

  return { byCrop, byGroup, totalHa };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface SowingSeasonComparisonProps {
  fields: (MockField & { farm_id: string })[];
  rotations: CropRotationEntry[];
  selectedSeason: string;
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white rounded-card shadow-card px-3 py-2 border border-soil-100">
      <p className="text-xs font-body font-semibold text-soil-800 mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} className="text-xs font-mono text-soil-600">
          {p.name}: {p.value?.toFixed(1)} ha
        </p>
      ))}
    </div>
  );
}

export function SowingSeasonComparison({
  fields,
  rotations,
  selectedSeason,
}: SowingSeasonComparisonProps) {
  const [isOpen, setIsOpen] = useState(false);

  const prevSeasonStr = useMemo(() => prevSeason(selectedSeason), [selectedSeason]);

  const currentBreakdown = useMemo(
    () => computeSeasonAreaBreakdown(fields, rotations, selectedSeason),
    [fields, rotations, selectedSeason],
  );

  const previousBreakdown = useMemo(
    () => computeSeasonAreaBreakdown(fields, rotations, prevSeasonStr),
    [fields, rotations, prevSeasonStr],
  );

  // Per-crop delta table
  const cropComparison = useMemo(() => {
    const allCrops = new Set([
      ...currentBreakdown.byCrop.keys(),
      ...previousBreakdown.byCrop.keys(),
    ]);
    return [...allCrops]
      .map((crop) => {
        const curr = currentBreakdown.byCrop.get(crop) ?? 0;
        const prev = previousBreakdown.byCrop.get(crop) ?? 0;
        return { crop, curr, prev, delta: curr - prev };
      })
      .sort((a, b) => b.curr - a.curr);
  }, [currentBreakdown, previousBreakdown]);

  // Badge summaries
  const newCrops = cropComparison.filter((c) => c.prev === 0 && c.curr > 0).map((c) => c.crop);
  const droppedCrops = cropComparison.filter((c) => c.curr === 0 && c.prev > 0).map((c) => c.crop);
  const unchanged = cropComparison.filter((c) => c.delta === 0 && c.curr > 0).length;

  // Stacked bar data by group
  const groupChartData = useMemo(() => {
    const allGroups = new Set([
      ...currentBreakdown.byGroup.keys(),
      ...previousBreakdown.byGroup.keys(),
    ]);
    return [...allGroups].map((group) => ({
      group: GROUP_LABELS[group],
      Biezacy: currentBreakdown.byGroup.get(group) ?? 0,
      Poprzedni: previousBreakdown.byGroup.get(group) ?? 0,
    }));
  }, [currentBreakdown, previousBreakdown]);

  return (
    <Card>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between"
      >
        <h3 className="font-body font-semibold text-soil-800">Porownanie sezonow</h3>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`text-soil-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {isOpen && (
        <div className="mt-4 space-y-4 animate-fade-in-up">
          {/* Badges */}
          <div className="flex flex-wrap gap-2">
            {newCrops.length > 0 && (
              <Badge variant="success" size="md">
                Nowe uprawy: {newCrops.join(', ')}
              </Badge>
            )}
            {droppedCrops.length > 0 && (
              <Badge variant="warning" size="md">
                Nie kontynuowane: {droppedCrops.join(', ')}
              </Badge>
            )}
            {unchanged > 0 && (
              <Badge variant="neutral" size="md">
                Bez zmian: {unchanged}
              </Badge>
            )}
          </div>

          {/* Delta table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-soil-200">
                  <th className="text-left px-3 py-2 text-xs font-body font-semibold text-soil-500 uppercase tracking-wider">Uprawa</th>
                  <th className="text-right px-3 py-2 text-xs font-body font-semibold text-soil-500 uppercase tracking-wider">{prevSeasonStr}</th>
                  <th className="text-right px-3 py-2 text-xs font-body font-semibold text-soil-500 uppercase tracking-wider">{selectedSeason}</th>
                  <th className="text-right px-3 py-2 text-xs font-body font-semibold text-soil-500 uppercase tracking-wider">Delta</th>
                </tr>
              </thead>
              <tbody>
                {cropComparison.map((row) => (
                  <tr key={row.crop} className="border-b border-soil-50">
                    <td className="px-3 py-2 font-body text-soil-700">{row.crop}</td>
                    <td className="px-3 py-2 text-right font-mono text-soil-500">{row.prev > 0 ? `${row.prev.toFixed(1)} ha` : '—'}</td>
                    <td className="px-3 py-2 text-right font-mono text-soil-700">{row.curr > 0 ? `${row.curr.toFixed(1)} ha` : '—'}</td>
                    <td className={`px-3 py-2 text-right font-mono font-medium ${row.delta > 0 ? 'text-field-700' : row.delta < 0 ? 'text-harvest-600' : 'text-soil-400'}`}>
                      {row.delta === 0 ? '—' : `${row.delta > 0 ? '+' : ''}${row.delta.toFixed(1)} ha`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Grouped bar chart */}
          {groupChartData.length > 0 && (
            <div>
              <h4 className="text-sm font-body font-semibold text-soil-700 mb-2">Areal wg grup — porownanie</h4>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={groupChartData} margin={{ left: 10, right: 10, top: 5, bottom: 5 }}>
                  <XAxis dataKey="group" tick={{ fontSize: 11, fill: '#6B5E52' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#6B5E52' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    wrapperStyle={{ fontSize: 12, fontFamily: 'var(--font-body)' }}
                  />
                  <Bar dataKey="Biezacy" fill="#5A8C3C" radius={[4, 4, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="Poprzedni" fill="#C8BDB0" radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
