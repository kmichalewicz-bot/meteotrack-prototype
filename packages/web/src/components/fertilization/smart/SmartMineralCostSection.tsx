'use client';

import { useMemo } from 'react';
import { Card } from '@/components/ui/card';
import {
  getFertilizersForNutrient,
  getMineralFertilizerById,
  calculateCosts,
  getCropPrice,
  type CostResult,
} from '@meteotrack/ctx-precision-ag-smart';

interface NutrientConfig {
  key: 'N' | 'P' | 'K' | 'Mg' | 'S';
  label: string;
  oxideLabel: string;
  color: string;
}

const NUTRIENT_CONFIGS: NutrientConfig[] = [
  { key: 'N', label: 'Azot', oxideLabel: 'N', color: 'text-green-700 border-green-200 bg-green-50' },
  { key: 'P', label: 'Fosfor', oxideLabel: 'P₂O₅', color: 'text-orange-700 border-orange-200 bg-orange-50' },
  { key: 'K', label: 'Potas', oxideLabel: 'K₂O', color: 'text-purple-700 border-purple-200 bg-purple-50' },
  { key: 'Mg', label: 'Magnez', oxideLabel: 'MgO', color: 'text-teal-700 border-teal-200 bg-teal-50' },
  { key: 'S', label: 'Siarka', oxideLabel: 'S', color: 'text-amber-600 border-amber-200 bg-amber-50' },
];

interface SmartMineralCostSectionProps {
  demands: { N: number; P: number; K: number; Mg: number; S: number };
  selections: Record<string, string>;
  onSelectionChange: (nutrient: string, fertilizerId: string) => void;
  customPrices: Record<string, number>;
  onCustomPriceChange: (fertilizerId: string, price: number) => void;
  cropId: string;
  plannedYield: number;
  cropPrice: number | null;
  onCropPriceChange: (p: number) => void;
  fieldArea: number;
}

export function SmartMineralCostSection({
  demands,
  selections,
  onSelectionChange,
  customPrices,
  onCustomPriceChange,
  cropId,
  plannedYield,
  cropPrice,
  onCropPriceChange,
  fieldArea,
}: SmartMineralCostSectionProps) {
  const defaultCropPrice = getCropPrice(cropId);
  const effectiveCropPrice = cropPrice ?? defaultCropPrice;

  // Calculate costs
  const costResult: CostResult | null = useMemo(() => {
    const sels = Object.entries(selections).map(([nutrient, fertilizerId]) => ({
      nutrient: nutrient as 'N' | 'P' | 'K' | 'Mg' | 'S',
      fertilizerId,
      customPrice: customPrices[fertilizerId],
    }));

    try {
      return calculateCosts({
        demands,
        selections: sels,
        cropId,
        plannedYield,
        customCropPrice: cropPrice ?? undefined,
        area: fieldArea,
      });
    } catch {
      return null;
    }
  }, [demands, selections, customPrices, cropId, plannedYield, cropPrice, fieldArea]);

  return (
    <div className="space-y-4">
      {/* Mineral fertilizer selection */}
      <Card className="p-4 space-y-3">
        <h3 className="text-sm font-semibold text-soil-900">Dobor nawozow mineralnych</h3>

        {NUTRIENT_CONFIGS.map(nc => {
          const demand = demands[nc.key];
          if (demand <= 0) return null;
          const options = getFertilizersForNutrient(nc.key);
          const selectedId = selections[nc.key] ?? options[0]?.id ?? '';
          const selectedFert = getMineralFertilizerById(selectedId);
          const price = selectedFert ? (customPrices[selectedId] ?? selectedFert.price) : 0;

          // Calculate kg of fertilizer needed
          const nutContentPct = selectedFert ? selectedFert[nc.key] : 0;
          const kgFert = nutContentPct > 0 ? demand / (nutContentPct / 100) : 0;

          return (
            <div key={nc.key} className={`rounded-lg border p-3 space-y-2 ${nc.color}`}>
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold">{nc.label} ({nc.oxideLabel})</span>
                <span className="text-xs font-mono font-bold">{Math.round(demand)} kg/ha</span>
              </div>

              <div className="flex gap-2">
                <select
                  value={selectedId}
                  onChange={(e) => onSelectionChange(nc.key, e.target.value)}
                  className="flex-1 rounded border border-soil-200 bg-white px-2 py-1.5 text-xs font-body text-soil-800"
                >
                  {options.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f[nc.key]}% {nc.oxideLabel}) — {customPrices[f.id] ?? f.price} zl/t
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => onCustomPriceChange(selectedId, Number(e.target.value))}
                  className="w-20 rounded border border-soil-200 bg-white px-2 py-1 text-xs font-mono text-right"
                  title="Cena zl/t"
                />
              </div>

              {/* Fertilizer kg conversion */}
              {kgFert > 0 && selectedFert && (
                <div className="text-[10px] opacity-70 font-medium">
                  = <span className="font-mono font-bold">{Math.round(kgFert)} kg</span> {selectedFert.name}/ha
                  {fieldArea > 1 && (
                    <span className="ml-2">
                      ({(kgFert * fieldArea / 1000).toFixed(1)} t na {fieldArea} ha)
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </Card>

      {/* Crop price + costs + profitability */}
      {costResult && (
        <>
          {/* Cost breakdown */}
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-soil-500 uppercase tracking-wider">Koszty nawozenia</h3>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-soil-400">Cena plonu:</span>
                <input
                  type="number"
                  value={effectiveCropPrice}
                  onChange={(e) => onCropPriceChange(Number(e.target.value))}
                  className="w-20 rounded border border-soil-200 px-2 py-1 text-xs font-mono text-right"
                />
                <span className="text-[10px] text-soil-400">zl/t</span>
              </div>
            </div>

            <div className="space-y-1.5">
              {costResult.items.map((item, i) => (
                <div key={i} className="flex justify-between items-center py-1.5 border-b border-soil-50 last:border-0">
                  <div>
                    <div className="text-xs font-semibold text-soil-700">{item.fertilizer.name}</div>
                    <div className="text-[10px] text-soil-400">
                      {Math.round(item.kgPerHa)} kg/ha &middot;{' '}
                      {(item.kgPerHa * fieldArea / 1000).toFixed(1)} t na {fieldArea} ha
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-mono font-bold text-stone-700">{Math.round(item.costPerHa)} zl/ha</div>
                    <div className="text-[10px] text-soil-400 font-mono">
                      {Math.round(item.costPerHa * fieldArea)} zl
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between pt-3 mt-2 border-t-2 border-soil-800 font-bold text-sm">
              <span>RAZEM:</span>
              <span className="font-mono text-stone-700">
                {Math.round(costResult.totalCostPerHa)} zl/ha &middot; {Math.round(costResult.totalCostField)} zl
              </span>
            </div>
          </Card>

          {/* Profitability */}
          <div className={`rounded-xl p-4 text-white ${
            costResult.profitPerHa > 0
              ? 'bg-gradient-to-br from-green-800 to-green-600'
              : 'bg-gradient-to-br from-red-800 to-red-600'
          }`}>
            <h3 className="text-[10px] font-semibold uppercase tracking-wider opacity-70 mb-3">Oplacalnosc</h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Przychod', value: costResult.revenuePerHa },
                { label: 'Nawozenie', value: costResult.totalCostPerHa },
                { label: 'Zostaje', value: costResult.profitPerHa },
              ].map(item => (
                <div key={item.label} className="text-center bg-white/10 rounded-lg p-2">
                  <div className="text-[10px] opacity-70">{item.label}</div>
                  <div className="text-lg font-bold font-mono">{Math.round(item.value)}</div>
                  <div className="text-[10px] opacity-60">zl/ha</div>
                </div>
              ))}
            </div>
            <div className="text-center mt-3 text-xs opacity-90">
              Na {fieldArea} ha: {Math.round(costResult.revenueField)} - {Math.round(costResult.totalCostField)} = {Math.round(costResult.profitField)} zl
            </div>
            <div className="text-center mt-2">
              {costResult.profitabilityRatio > 2 ? (
                <span className="inline-block bg-white/20 px-3 py-1 rounded-full text-xs font-semibold">
                  Oplacalnosc: bardzo dobra ({costResult.profitabilityRatio.toFixed(1)}x)
                </span>
              ) : costResult.profitabilityRatio > 1.3 ? (
                <span className="inline-block bg-white/20 px-3 py-1 rounded-full text-xs font-semibold">
                  Dobra ({costResult.profitabilityRatio.toFixed(1)}x)
                </span>
              ) : costResult.profitabilityRatio > 1 ? (
                <span className="inline-block bg-yellow-500/30 px-3 py-1 rounded-full text-xs font-semibold">
                  Niska — zmniejsz korekty glebowe
                </span>
              ) : (
                <span className="inline-block bg-red-500/30 px-3 py-1 rounded-full text-xs font-semibold">
                  Nawozenie przekracza przychod!
                </span>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
