/**
 * Organic fertilizer database for the Smart Fertilization Plan.
 * Source: JSX calculator (Grzebisz & Szczepaniak, UP Poznan).
 *
 * Key feature: multi-year utilization rates (nR, sR, mgR) — year 1/2/3.
 * P and K have fixed utilization: year 1 = 0.7/0.8, year 2 = 0.1/0.1, year 3 = 0.
 * Units: kg nutrient per 1 t (or 1 m3) of fertilizer.
 */

export interface OrganicFertilizerDef {
  id: string;
  name: string;
  /** Unit: "t" for solid, "m3" for liquid */
  unit: 't' | 'm3';
  /** Nutrient content (kg per unit) */
  N: number;
  P: number;  // as P2O5
  K: number;  // as K2O
  S: number;
  Mg: number; // as MgO
  /** N utilization rates per year [year1, year2, year3] */
  nR: readonly [number, number, number];
  /** S utilization rates per year [year1, year2, year3] */
  sR: readonly [number, number, number];
  /** Mg utilization rates per year [year1, year2, year3] */
  mgR: readonly [number, number, number];
}

/** Fixed P utilization per year (all organic fertilizers). */
export const ORGANIC_P_UTILIZATION: readonly [number, number, number] = [0.7, 0.1, 0];

/** Fixed K utilization per year (all organic fertilizers). */
export const ORGANIC_K_UTILIZATION: readonly [number, number, number] = [0.8, 0.1, 0];

export const ORGANIC_FERTILIZERS: readonly OrganicFertilizerDef[] = [
  { id: 'cat_m', name: 'Obornik bydlecy', unit: 't', N: 5, P: 3.5, K: 6.5, S: 0.45, Mg: 1.5, nR: [0.35, 0.12, 0.05], sR: [0.40, 0.15, 0.05], mgR: [0.45, 0.30, 0.125] },
  { id: 'pig_m', name: 'Obornik swinski', unit: 't', N: 6.5, P: 7.5, K: 5.5, S: 0.65, Mg: 2.5, nR: [0.35, 0.12, 0.05], sR: [0.40, 0.15, 0.05], mgR: [0.45, 0.30, 0.125] },
  { id: 'pou_f', name: 'Ob. drobiowy', unit: 't', N: 12.5, P: 7.5, K: 6.5, S: 1.25, Mg: 2, nR: [0.45, 0.15, 0.05], sR: [0.45, 0.15, 0.05], mgR: [0.45, 0.30, 0.125] },
  { id: 'cat_s', name: 'Gnojowica bydl.', unit: 'm3', N: 4, P: 2, K: 5.2, S: 0.4, Mg: 0.8, nR: [0.60, 0.12, 0], sR: [0.50, 0.15, 0], mgR: [0.65, 0.25, 0] },
  { id: 'pig_s', name: 'Gnojowica swinska', unit: 'm3', N: 5, P: 3.35, K: 3.35, S: 0.5, Mg: 1, nR: [0.60, 0.12, 0], sR: [0.50, 0.15, 0], mgR: [0.65, 0.25, 0] },
  { id: 'dig', name: 'Poferment', unit: 'm3', N: 4.72, P: 2.84, K: 2.64, S: 0.7, Mg: 0.64, nR: [0.60, 0.12, 0], sR: [0.50, 0.15, 0], mgR: [0.65, 0.25, 0] },
] as const;

/**
 * Calculate nutrient credit from organic fertilizer for a given year.
 * @param fert Organic fertilizer definition
 * @param dose Amount applied (t/ha or m3/ha)
 * @param year Utilization year (1, 2, or 3)
 */
export function calculateOrganicCredit(
  fert: OrganicFertilizerDef,
  dose: number,
  year: 1 | 2 | 3,
): { N: number; P: number; K: number; Mg: number; S: number } {
  const i = year - 1;
  return {
    N: fert.N * dose * (fert.nR[i] ?? 0),
    P: fert.P * dose * (ORGANIC_P_UTILIZATION[i] ?? 0),
    K: fert.K * dose * (ORGANIC_K_UTILIZATION[i] ?? 0),
    Mg: fert.Mg * dose * (fert.mgR[i] ?? 0),
    S: fert.S * dose * (fert.sR[i] ?? 0),
  };
}
