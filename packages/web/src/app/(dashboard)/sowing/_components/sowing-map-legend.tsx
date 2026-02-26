'use client';

import type { CropGroup } from '@/lib/mock-data/types';

export const CROP_GROUP_COLORS: Record<CropGroup, string> = {
  cereals: '#D4A76A',
  oilseeds: '#E8B960',
  root_crops: '#C7956D',
  legumes: '#6AB06A',
  grasses: '#4E9A4E',
  other: '#B5A08E',
};

export const NO_PLAN_COLOR = '#E8DDD0';

const GROUP_LABELS: Record<CropGroup, string> = {
  cereals: 'Zboza',
  oilseeds: 'Oleiste',
  root_crops: 'Okopowe',
  legumes: 'Straczkowe',
  grasses: 'Trawy',
  other: 'Inne',
};

interface SowingMapLegendProps {
  className?: string;
}

export function SowingMapLegend({ className = '' }: SowingMapLegendProps) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {(Object.entries(CROP_GROUP_COLORS) as [CropGroup, string][]).map(([group, color]) => (
        <div key={group} className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: color }} />
          <span className="text-xs font-body text-soil-500">
            {GROUP_LABELS[group]}
          </span>
        </div>
      ))}
      <div className="flex items-center gap-1.5">
        <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: NO_PLAN_COLOR }} />
        <span className="text-xs font-body text-soil-400">Brak planu</span>
      </div>
    </div>
  );
}
