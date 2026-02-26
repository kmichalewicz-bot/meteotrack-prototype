'use client';

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import type { SowingFieldFeature } from './sowing-plan-map-view';
import { CROP_GROUP_COLORS, NO_PLAN_COLOR, SowingMapLegend } from './sowing-map-legend';
import { getFieldCropForSeason } from '@/lib/mock-data/crop-rotation-utils';
import type { CropRotationEntry, MockField, FieldPartition } from '@/lib/mock-data/types';

const SowingPlanMapView = dynamic(
  () => import('./sowing-plan-map-view').then((m) => ({ default: m.SowingPlanMapView })),
  { ssr: false, loading: () => <div className="w-full h-full min-h-[400px] flex items-center justify-center text-soil-400 font-body text-sm">Ladowanie mapy...</div> },
);

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

interface SowingPlanMapProps {
  fields: (MockField & { farm_id: string })[];
  cropRotations: CropRotationEntry[];
  fieldPartitions: FieldPartition[];
  selectedSeason: string;
  selectedFieldId?: string | null;
  onFieldClick?: (fieldId: string) => void;
}

export function SowingPlanMap({
  fields,
  cropRotations,
  fieldPartitions,
  selectedSeason,
  selectedFieldId,
  onFieldClick,
}: SowingPlanMapProps) {
  // Build partition-aware field features for the map
  const mapFields: SowingFieldFeature[] = useMemo(() => {
    const result: SowingFieldFeature[] = [];

    for (const field of fields) {
      if (!field.boundary) continue;

      // Check if this field has partitions for the season
      const partitions = fieldPartitions
        .filter((p) => p.field_id === field.id && p.season === selectedSeason)
        .sort((a, b) => a.sortOrder - b.sortOrder);

      if (partitions.length > 0) {
        // Split field: create a feature per partition
        for (const partition of partitions) {
          const partitionEntry = cropRotations.find(
            (e) => e.field_id === field.id && e.season === selectedSeason && e.seasonType === 'main' && e.partition_id === partition.id,
          );
          const color = partitionEntry
            ? CROP_GROUP_COLORS[partitionEntry.cropGroup] ?? NO_PLAN_COLOR
            : NO_PLAN_COLOR;

          result.push({
            id: field.id, // use field.id so clicking selects the parent field
            name: field.name,
            cropName: partitionEntry?.crop ?? 'Brak planu',
            displayColor: color,
            areaHectares: partition.areaHectares,
            boundary: partition.boundary ?? field.boundary, // fallback to parent if no partition boundary
            partitionLabel: partition.label,
          });
        }
      } else {
        // Normal field: single feature
        const entry = getFieldCropForSeason(cropRotations, field.id, selectedSeason);
        const color = entry
          ? CROP_GROUP_COLORS[entry.cropGroup] ?? NO_PLAN_COLOR
          : NO_PLAN_COLOR;

        result.push({
          id: field.id,
          name: field.name,
          cropName: entry?.crop ?? 'Brak planu',
          displayColor: color,
          areaHectares: field.area_ha,
          boundary: field.boundary,
        });
      }
    }

    return result;
  }, [fields, cropRotations, fieldPartitions, selectedSeason]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px] text-soil-400 font-body text-sm">
        Brak tokena Mapbox (NEXT_PUBLIC_MAPBOX_TOKEN)
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <SowingPlanMapView
        accessToken={MAPBOX_TOKEN}
        fields={mapFields}
        selectedFieldId={selectedFieldId}
        onFieldClick={onFieldClick}
        className="w-full h-full"
      />
      {/* Legend overlay */}
      <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-2 shadow-md border border-soil-100">
        <SowingMapLegend />
      </div>
    </div>
  );
}
