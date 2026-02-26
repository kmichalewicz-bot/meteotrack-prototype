'use client';

import { Card } from '@/components/ui/card';
import { SowingCropForm } from './sowing-crop-form';
import type { CropRotationEntry, MockField } from '@/lib/mock-data/types';

interface SowingInlineEditRowProps {
  field: MockField & { farm_id: string };
  entry: CropRotationEntry | undefined;
  season: string;
  allEntries: CropRotationEntry[];
  onSave: (entry: CropRotationEntry) => void;
  onCancel: () => void;
}

export function SowingInlineEditRow({
  field,
  entry,
  season,
  allEntries,
  onSave,
  onCancel,
}: SowingInlineEditRowProps) {
  return (
    <td colSpan={8} className="px-3 py-3">
      <Card className="border border-soil-200">
        <SowingCropForm
          fieldId={field.id}
          farmId={field.farm_id}
          areaHa={field.area_ha}
          entry={entry}
          season={season}
          allEntries={allEntries}
          onSave={onSave}
          onCancel={onCancel}
        />
      </Card>
    </td>
  );
}
