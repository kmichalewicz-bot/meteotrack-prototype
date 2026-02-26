/**
 * Mineral fertilizer database for the Smart Fertilization Plan.
 * Source: JSX calculator (market prices Feb 2026).
 *
 * All nutrient contents in % (e.g. N:46 means 46% N).
 * Prices in PLN per tonne.
 */

export interface MineralFertilizerDef {
  id: string;
  name: string;
  /** Nutrient content in % */
  N: number;
  P: number;  // as P2O5
  K: number;  // as K2O
  Mg: number; // as MgO
  S: number;
  /** Default price PLN/tonne */
  price: number;
}

export const MINERAL_FERTILIZERS: readonly MineralFertilizerDef[] = [
  { id: 'urea', name: 'Mocznik 46%N', N: 46, P: 0, K: 0, Mg: 0, S: 0, price: 2200 },
  { id: 'an', name: 'Saletra amon. 34%N', N: 34, P: 0, K: 0, Mg: 0, S: 0, price: 1620 },
  { id: 'sal27', name: 'Saletrzak 27%N', N: 27, P: 0, K: 0, Mg: 0, S: 0, price: 1430 },
  { id: 'salros', name: 'Saletrosan 26N+13S', N: 26, P: 0, K: 0, Mg: 0, S: 13, price: 1580 },
  { id: 'as', name: 'Siarczan amonu 21N+24S', N: 21, P: 0, K: 0, Mg: 0, S: 24, price: 1290 },
  { id: 'dap', name: 'Polidap 18N-46P', N: 18, P: 46, K: 0, Mg: 0, S: 0, price: 3400 },
  { id: 'map', name: 'MAP 12N-52P', N: 12, P: 52, K: 0, Mg: 0, S: 0, price: 2750 },
  { id: 'sp40', name: 'Superfosfat 40%P', N: 0, P: 40, K: 0, Mg: 0, S: 0, price: 2500 },
  { id: 'kcl', name: 'Sol potasowa 60%K', N: 0, P: 0, K: 60, Mg: 0, S: 0, price: 1680 },
  { id: 'kk', name: 'KornKali 40K+6Mg', N: 0, P: 0, K: 40, Mg: 6, S: 4, price: 1550 },
  { id: 'kiz', name: 'Kizeryt 15Mg+20S', N: 0, P: 0, K: 0, Mg: 15, S: 20, price: 1800 },
] as const;

/** Get mineral fertilizer by id. */
export function getMineralFertilizerById(id: string): MineralFertilizerDef | undefined {
  return MINERAL_FERTILIZERS.find(f => f.id === id);
}

/** Get all fertilizers that contain a given nutrient. */
export function getFertilizersForNutrient(nutrient: 'N' | 'P' | 'K' | 'Mg' | 'S'): MineralFertilizerDef[] {
  return MINERAL_FERTILIZERS.filter(f => f[nutrient] > 0);
}
