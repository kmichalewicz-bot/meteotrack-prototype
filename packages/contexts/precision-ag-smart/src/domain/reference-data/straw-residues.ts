/**
 * Straw / crop residue database for the Smart Fertilization Plan.
 * Source: JSX calculator.
 *
 * Content = kg nutrient per 1 tonne of residue.
 * Utilization = fraction available in first year after incorporation.
 * Only P2O5 and K2O are credited from straw residues.
 */

export interface StrawResidueType {
  id: string;
  name: string;
}

export interface StrawContent {
  P: number;  // kg P2O5/t
  K: number;  // kg K2O/t
}

export interface StrawUtilization {
  P: number;  // fraction
  K: number;  // fraction
}

export const STRAW_TYPES: readonly StrawResidueType[] = [
  { id: 'none', name: 'Brak' },
  { id: 'cereal', name: 'Sloma zbozowa' },
  { id: 'corn', name: 'Sloma kukurydziana' },
  { id: 'rapeseed', name: 'Sloma rzepakowa' },
  { id: 'beet_leaves', name: 'Liscie buraczane' },
] as const;

/** Nutrient content per straw type (kg/t). */
export const STRAW_CONTENT: Record<string, StrawContent> = {
  cereal: { P: 2, K: 15 },
  corn: { P: 3, K: 20 },
  rapeseed: { P: 5, K: 30 },
  beet_leaves: { P: 0.6, K: 5 },
};

/** Utilization factor per straw type (fraction available in year 1). */
export const STRAW_UTILIZATION: Record<string, StrawUtilization> = {
  cereal: { P: 0.2, K: 0.5 },
  corn: { P: 0.2, K: 0.5 },
  rapeseed: { P: 0.2, K: 0.5 },
  beet_leaves: { P: 0.3, K: 0.6 },
};

/** Predecessor → typical straw types. */
export const STRAW_PREDECESSORS: Record<string, string[]> = {
  wh_w: ['rapeseed', 'corn'],
  wh_s: ['cereal'],
  trit: ['rapeseed', 'cereal'],
  rye: ['cereal'],
  ba_w: ['rapeseed'],
  ba_sf: ['cereal'],
  ba_sm: ['cereal'],
  oat: ['cereal'],
  rape: ['cereal'],
  co_g: ['cereal'],
  sb: ['cereal'],
  po_l: ['cereal'],
  pea: ['cereal'],
  faba: ['cereal'],
  lup: ['cereal'],
};

/**
 * Calculate P2O5 and K2O credit from straw residue.
 * @param type Straw type id
 * @param amount Tonnes per hectare
 */
export function calculateStrawCredit(
  type: string,
  amount: number,
): { P: number; K: number } {
  if (!type || type === 'none' || !amount || !STRAW_CONTENT[type]) {
    return { P: 0, K: 0 };
  }
  const content = STRAW_CONTENT[type];
  const util = STRAW_UTILIZATION[type];
  return {
    P: amount * content.P * util.P,
    K: amount * content.K * util.K,
  };
}
