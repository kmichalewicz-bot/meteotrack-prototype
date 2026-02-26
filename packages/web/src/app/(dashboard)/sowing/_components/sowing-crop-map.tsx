'use client';

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import type { FieldFeature } from '@/components/map/FieldMap';
import type { CropRotationEntry, MockField } from '@/lib/mock-data/types';
import { CROP_GROUP_COLORS, NO_PLAN_COLOR, SowingMapLegend } from './sowing-map-legend';

const FieldMap = dynamic(
  () => import('@/components/map/FieldMap').then((m) => ({ default: m.FieldMap })),
  { ssr: false },
);

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

interface SowingCropMapProps {
  fields: (MockField & { farm_id: string })[];
  entries: CropRotationEntry[];
  selectedSeason: string;
  entryMap: Map<string, CropRotationEntry>;
  onFieldClick?: (fieldId: string) => void;
}

export function SowingCropMap({
  fields,
  entries,
  selectedSeason,
  entryMap,
  onFieldClick,
}: SowingCropMapProps) {
  const mapFields: FieldFeature[] = useMemo(() => {
    return fields
      .filter((f) => f.boundary != null)
      .map((f) => {
        const entry = entryMap.get(f.id);
        const color = entry
          ? CROP_GROUP_COLORS[entry.cropGroup] ?? NO_PLAN_COLOR
          : NO_PLAN_COLOR;
        return {
          id: f.id,
          name: f.name,
          cropName: entry?.crop ?? 'Brak planu',
          displayColor: color,
          areaHectares: f.area_ha,
          boundary: f.boundary ?? null,
        };
      });
  }, [fields, entryMap]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="flex items-center justify-center min-h-[400px] text-soil-400 font-body text-sm">
        Brak tokena Mapbox (NEXT_PUBLIC_MAPBOX_TOKEN)
      </div>
    );
  }

  return (
    <div className="min-h-[400px] h-full">
      <FieldMap
        accessToken={MAPBOX_TOKEN}
        fields={mapFields}
        onFieldClick={onFieldClick}
      />
      <SowingMapLegend className="mt-3" />
    </div>
  );
}
