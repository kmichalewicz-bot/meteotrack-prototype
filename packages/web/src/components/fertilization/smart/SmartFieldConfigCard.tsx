'use client';

import { useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { getSmartCrops, type SmartCropDef, CROP_GROUP_NAMES, type CropGroup } from '@meteotrack/ctx-precision-ag-smart';

interface SmartFieldConfigCardProps {
  /** Field name (display only) */
  fieldName: string;
  /** Field area in ha */
  fieldArea: number;
  /** Current field crop name (from farm data) */
  fieldCropName: string;
  /** Selected smart crop id */
  selectedCropId: string;
  onCropChange: (cropId: string) => void;
  plannedYield: number;
  onYieldChange: (v: number) => void;
  season: string;
  onSeasonChange: (s: string) => void;
}

/** Max yield per crop group for slider range */
function getMaxYield(crop: SmartCropDef | undefined): number {
  if (!crop) return 15;
  if (crop.grp === 'lf') return crop.id === 'sb' ? 100 : 60; // burak 100, ziemniak 60
  if (crop.grp === 'oil') return 7;
  if (crop.grp === 'leg') return 8;
  return 15; // cereals
}

export function SmartFieldConfigCard({
  fieldName,
  fieldArea,
  fieldCropName,
  selectedCropId,
  onCropChange,
  plannedYield,
  onYieldChange,
  season,
  onSeasonChange,
}: SmartFieldConfigCardProps) {
  const crops = useMemo(() => getSmartCrops(), []);

  const groupedCrops = useMemo(() => {
    const groups: Record<CropGroup, SmartCropDef[]> = { cer: [], oil: [], leg: [], lf: [] };
    for (const c of crops) {
      groups[c.grp].push(c);
    }
    return groups;
  }, [crops]);

  const selectedCrop = useMemo(() => crops.find(c => c.id === selectedCropId), [crops, selectedCropId]);
  const maxYield = getMaxYield(selectedCrop);

  return (
    <Card className="p-4 space-y-3">
      {/* Field info bar */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-soil-900">{fieldName}</h3>
          <p className="text-xs text-soil-500">{fieldArea} ha &middot; Uprawa na polu: <span className="font-medium text-soil-700">{fieldCropName}</span></p>
        </div>
        <div>
          <select
            value={season}
            onChange={(e) => onSeasonChange(e.target.value)}
            className="rounded-lg border border-soil-200 px-2 py-1.5 text-xs font-body text-soil-800 focus:ring-2 focus:ring-field-500 focus:border-transparent"
          >
            <option value="2025/26">2025/26</option>
            <option value="2026/27">2026/27</option>
            <option value="2027/28">2027/28</option>
          </select>
        </div>
      </div>

      {/* Crop selector */}
      <div>
        <label className="block text-xs font-semibold text-soil-500 uppercase tracking-wider mb-1">Uprawa (plan nawozenia)</label>
        <select
          value={selectedCropId}
          onChange={(e) => {
            onCropChange(e.target.value);
            const c = crops.find(cr => cr.id === e.target.value);
            if (c) onYieldChange(c.dy);
          }}
          className="w-full rounded-lg border border-soil-200 px-3 py-2 text-sm font-body text-soil-800 focus:ring-2 focus:ring-field-500 focus:border-transparent"
        >
          <option value="">Wybierz uprawe...</option>
          {(Object.keys(groupedCrops) as CropGroup[]).map(grp => (
            <optgroup key={grp} label={CROP_GROUP_NAMES[grp]}>
              {groupedCrops[grp].map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* Yield slider */}
      {selectedCrop && (
        <div>
          <label className="block text-xs font-semibold text-soil-500 uppercase tracking-wider mb-1">
            Planowany plon
          </label>
          <input
            type="range"
            min={0.5}
            max={maxYield}
            step={0.5}
            value={plannedYield}
            onChange={(e) => onYieldChange(Number(e.target.value))}
            className="w-full accent-stone-600"
          />
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-soil-400">0.5</span>
            <span className="font-mono font-bold text-stone-700 text-sm">{plannedYield} t/ha</span>
            <span className="text-[10px] text-soil-400">{maxYield}</span>
          </div>
          <p className="text-[10px] text-soil-400 mt-0.5">
            Domyslny: {selectedCrop.dy} t/ha
          </p>
        </div>
      )}

      {/* Crop tip */}
      {selectedCrop?.tip && (
        <div className="rounded-lg bg-field-50 border border-field-200 px-3 py-2 text-xs text-field-700">
          <span className="font-semibold">Wskazowka:</span> {selectedCrop.tip}
        </div>
      )}
    </Card>
  );
}
