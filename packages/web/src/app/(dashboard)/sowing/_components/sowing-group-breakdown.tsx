'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { CropGroup, CropRotationStatus } from '@/lib/mock-data/types';

const groupLabels: Record<CropGroup, string> = {
  cereals: 'Zboza',
  oilseeds: 'Oleiste',
  root_crops: 'Okopowe',
  legumes: 'Straczkowe',
  grasses: 'Trawy',
  other: 'Inne',
};

const statusLabels: Record<CropRotationStatus, string> = {
  planned: 'Planowany',
  sown: 'Zasiany',
  growing: 'Rosnie',
  harvested: 'Zebrany',
  failed: 'Nieudany',
};

const statusVariant: Record<CropRotationStatus, 'neutral' | 'info' | 'success' | 'warning' | 'error'> = {
  planned: 'neutral',
  sown: 'info',
  growing: 'success',
  harvested: 'success',
  failed: 'error',
};

interface SowingGroupBreakdownProps {
  selectedSeason: string;
  byGroup: Record<string, number>;
  byStatus: Record<string, number>;
}

export function SowingGroupBreakdown({ selectedSeason, byGroup, byStatus }: SowingGroupBreakdownProps) {
  if (Object.keys(byGroup).length === 0) return null;

  return (
    <Card>
      <h3 className="font-body font-semibold text-soil-800 mb-3">Grupy upraw — {selectedSeason}</h3>
      <div className="flex flex-wrap gap-2">
        {Object.entries(byGroup)
          .sort(([, a], [, b]) => b - a)
          .map(([group, count]) => (
            <div
              key={group}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-soil-50 border border-soil-200 rounded-button"
            >
              <span className="text-sm font-body text-soil-700">{groupLabels[group as CropGroup] ?? group}</span>
              <span className="text-xs font-mono font-semibold text-soil-900 bg-soil-200 px-1.5 py-0.5 rounded">
                {count}
              </span>
            </div>
          ))}
      </div>

      <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-soil-100">
        {Object.entries(byStatus)
          .sort(([, a], [, b]) => b - a)
          .map(([status, count]) => (
            <Badge key={status} variant={statusVariant[status as CropRotationStatus] ?? 'neutral'} size="md">
              {statusLabels[status as CropRotationStatus] ?? status}: {count}
            </Badge>
          ))}
      </div>
    </Card>
  );
}
