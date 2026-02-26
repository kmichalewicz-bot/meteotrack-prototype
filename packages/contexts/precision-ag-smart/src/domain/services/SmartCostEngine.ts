/**
 * Smart Cost Engine — calculates fertilizer costs and profitability.
 *
 * Algorithm:
 * 1. Takes final nutrient demands (N, P2O5, K2O, MgO, S) from the field summary.
 * 2. For each nutrient, user selects a mineral fertilizer.
 * 3. Processing order: P → K → Mg → N → S (to account for cross-nutrient content).
 * 4. For each nutrient: calculate kg of fertilizer needed, subtract ALL nutrients
 *    that fertilizer provides from remaining demand.
 * 5. Calculate cost per ha and total cost.
 * 6. Calculate profitability: revenue = crop price × yield, profit = revenue - cost.
 */
import { getMineralFertilizerById, type MineralFertilizerDef } from '../reference-data/smart-mineral-fertilizers';
import { getCropPrice } from '../reference-data/crop-prices';

// ---------------------------------------------------------------------------
// Input types
// ---------------------------------------------------------------------------

export interface FertilizerSelection {
  /** Nutrient this fertilizer is selected for */
  nutrient: 'N' | 'P' | 'K' | 'Mg' | 'S';
  /** Mineral fertilizer id */
  fertilizerId: string;
  /** Custom price override (PLN/t). If undefined, uses default. */
  customPrice?: number;
}

export interface CostCalculationParams {
  /** Nutrient demands in kg/ha (from field summary) */
  demands: { N: number; P: number; K: number; Mg: number; S: number };
  /** Selected fertilizers per nutrient */
  selections: FertilizerSelection[];
  /** Crop id (for default price lookup) */
  cropId: string;
  /** Planned yield (t/ha) */
  plannedYield: number;
  /** Custom crop price (PLN/t). If undefined, uses default. */
  customCropPrice?: number;
  /** Field area (ha). Default 1. */
  area?: number;
}

// ---------------------------------------------------------------------------
// Result types
// ---------------------------------------------------------------------------

export interface FertilizerCostItem {
  fertilizer: MineralFertilizerDef;
  nutrient: string;
  /** kg of fertilizer per ha */
  kgPerHa: number;
  /** Price per tonne */
  pricePerTonne: number;
  /** Cost per ha (PLN) */
  costPerHa: number;
}

export interface CostResult {
  items: FertilizerCostItem[];
  /** Total fertilization cost per ha */
  totalCostPerHa: number;
  /** Total fertilization cost for entire area */
  totalCostField: number;
  /** Revenue per ha */
  revenuePerHa: number;
  /** Revenue for entire area */
  revenueField: number;
  /** Profit per ha (revenue - cost) */
  profitPerHa: number;
  /** Profit for entire area */
  profitField: number;
  /** Profitability ratio (revenue / cost). >1 = profitable. */
  profitabilityRatio: number;
  /** Area (ha) */
  area: number;
}

// ---------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------

/** Fixed processing order: P first to capture cross-nutrient in DAP/MAP. */
const NUTRIENT_ORDER: readonly ('P' | 'K' | 'Mg' | 'N' | 'S')[] = ['P', 'K', 'Mg', 'N', 'S'];

export function calculateCosts(params: CostCalculationParams): CostResult {
  const area = params.area ?? 1;
  const remaining = { ...params.demands };
  const items: FertilizerCostItem[] = [];
  let totalCostPerHa = 0;

  // Build selection map
  const selMap = new Map<string, FertilizerSelection>();
  for (const sel of params.selections) {
    selMap.set(sel.nutrient, sel);
  }

  for (const nut of NUTRIENT_ORDER) {
    const sel = selMap.get(nut);
    if (!sel || remaining[nut] <= 0) continue;

    const fert = getMineralFertilizerById(sel.fertilizerId);
    if (!fert) continue;

    // Nutrient content in fertilizer (%)
    const nutContentPct = getNutrientContent(fert, nut);
    if (nutContentPct <= 0) continue;

    // kg of fertilizer needed to satisfy demand for this nutrient
    const kgFert = remaining[nut] / (nutContentPct / 100);

    // Price
    const price = sel.customPrice ?? fert.price;

    // Cost
    const cost = (kgFert / 1000) * price;

    // Subtract ALL nutrients this fertilizer provides
    remaining.N = Math.max(0, remaining.N - (kgFert * fert.N / 100));
    remaining.P = Math.max(0, remaining.P - (kgFert * fert.P / 100));
    remaining.K = Math.max(0, remaining.K - (kgFert * fert.K / 100));
    remaining.Mg = Math.max(0, remaining.Mg - (kgFert * fert.Mg / 100));
    remaining.S = Math.max(0, remaining.S - (kgFert * fert.S / 100));

    items.push({
      fertilizer: fert,
      nutrient: nut,
      kgPerHa: r2(kgFert),
      pricePerTonne: price,
      costPerHa: r2(cost),
    });

    totalCostPerHa += cost;
  }

  totalCostPerHa = r2(totalCostPerHa);

  // Revenue
  const cropPrice = params.customCropPrice ?? getCropPrice(params.cropId);
  const revenuePerHa = r2(cropPrice * params.plannedYield);

  const profitPerHa = r2(revenuePerHa - totalCostPerHa);
  const profitabilityRatio = totalCostPerHa > 0 ? r2(revenuePerHa / totalCostPerHa) : 99;

  return {
    items,
    totalCostPerHa,
    totalCostField: r2(totalCostPerHa * area),
    revenuePerHa,
    revenueField: r2(revenuePerHa * area),
    profitPerHa,
    profitField: r2(profitPerHa * area),
    profitabilityRatio,
    area,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getNutrientContent(fert: MineralFertilizerDef, nutrient: 'N' | 'P' | 'K' | 'Mg' | 'S'): number {
  return fert[nutrient];
}

function r2(v: number): number {
  return Math.round(v * 100) / 100;
}
