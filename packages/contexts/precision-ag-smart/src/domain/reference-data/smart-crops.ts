/**
 * Crop database for the Smart Fertilization Plan.
 * Source: JSX calculator (Grzebisz & Szczepaniak, UP Poznan).
 *
 * Units: kg nutrient per 1 tonne of product (main or side).
 * ratio = side product mass per 1 t of main product.
 * dy = default yield (t/ha).
 */
import type { CropGroup } from './types';

export interface SmartCropDef {
  id: string;
  name: string;
  grp: CropGroup;
  /** Nutrient content in main product (kg/t) */
  main: { N: number; P: number; K: number; Mg: number; S: number };
  /** Nutrient content in side product (kg/t) — only N, P, K used */
  side: { N: number; P: number; K: number };
  /** Side product ratio (t side / t main) */
  ratio: number;
  /** Default yield (t/ha) */
  dy: number;
  /** Short agronomic tip */
  tip: string;
}

export const SMART_CROPS: readonly SmartCropDef[] = [
  { id: 'wh_w', name: 'Pszenica ozima', grp: 'cer', main: { N: 27, P: 8, K: 5, Mg: 3, S: 4.5 }, side: { N: 5, P: 2.5, K: 12.5 }, ratio: 1.1, dy: 6, tip: 'Azot w 2-3 dawkach.' },
  { id: 'wh_s', name: 'Pszenica jara', grp: 'cer', main: { N: 27, P: 8, K: 5, Mg: 3, S: 4.5 }, side: { N: 5, P: 2.5, K: 12.5 }, ratio: 1.1, dy: 5.5, tip: 'N w 1-2 dawkach.' },
  { id: 'trit', name: 'Pszenzyto', grp: 'cer', main: { N: 27, P: 8.5, K: 5, Mg: 3, S: 3.5 }, side: { N: 5, P: 2.5, K: 13 }, ratio: 1.3, dy: 5, tip: 'N wiosna w 2 dawkach.' },
  { id: 'rye', name: 'Zyto', grp: 'cer', main: { N: 24, P: 8, K: 5, Mg: 2.5, S: 3 }, side: { N: 4, P: 2.5, K: 12.5 }, ratio: 1.4, dy: 4.5, tip: 'Toleruje kwasne gleby.' },
  { id: 'ba_w', name: 'Jeczmien ozimy', grp: 'cer', main: { N: 24, P: 9, K: 5.5, Mg: 2.5, S: 3.5 }, side: { N: 5, P: 2.5, K: 13 }, ratio: 1.0, dy: 5.5, tip: 'N w 2 dawkach.' },
  { id: 'ba_sf', name: 'Jeczmien jary', grp: 'cer', main: { N: 24, P: 9, K: 5.5, Mg: 2.5, S: 4 }, side: { N: 5, P: 2.5, K: 12 }, ratio: 1.0, dy: 5, tip: 'Przedsiewnie + poglowne.' },
  { id: 'ba_sm', name: 'Jeczmien browarny', grp: 'cer', main: { N: 21, P: 9, K: 5.5, Mg: 2.5, S: 4 }, side: { N: 5, P: 2.5, K: 12 }, ratio: 1.0, dy: 5, tip: 'N max 80-100 kg/ha.' },
  { id: 'oat', name: 'Owies', grp: 'cer', main: { N: 22.2, P: 8.5, K: 5.5, Mg: 3, S: 3.5 }, side: { N: 6, P: 3, K: 19 }, ratio: 1.5, dy: 4.5, tip: 'Reaguje na K.' },
  { id: 'rape', name: 'Rzepak ozimy', grp: 'oil', main: { N: 50, P: 21, K: 11, Mg: 8, S: 20 }, side: { N: 7, P: 4, K: 20 }, ratio: 3.0, dy: 3.5, tip: 'Jesienia 40-60 N. S=30-50 kg!' },
  { id: 'co_g', name: 'Kukurydza ziarno', grp: 'cer', main: { N: 26, P: 8, K: 5.5, Mg: 4, S: 4 }, side: { N: 9, P: 3.5, K: 21 }, ratio: 1.2, dy: 8, tip: 'N w fazie 6-8 lisci.' },
  { id: 'sb', name: 'Burak cukrowy', grp: 'lf', main: { N: 3.5, P: 0.6, K: 1.75, Mg: 0.8, S: 0.8 }, side: { N: 3.5, P: 0.8, K: 5 }, ratio: 0.8, dy: 50, tip: 'K jesienia.' },
  { id: 'po_l', name: 'Ziemniak', grp: 'lf', main: { N: 4.2, P: 0.4, K: 2.5, Mg: 0.8, S: 0.5 }, side: { N: 3, P: 0, K: 0 }, ratio: 0.1, dy: 30, tip: 'Unikaj chlorkowego K.' },
  { id: 'pea', name: 'Groch', grp: 'leg', main: { N: 8, P: 10, K: 16, Mg: 5, S: 6.5 }, side: { N: 8, P: 2.5, K: 18 }, ratio: 1.1, dy: 3, tip: 'Bobowata - bez N.' },
  { id: 'faba', name: 'Bobik', grp: 'leg', main: { N: 8, P: 12.5, K: 14, Mg: 5, S: 6.5 }, side: { N: 8, P: 4, K: 21 }, ratio: 1.5, dy: 3.5, tip: 'Duze P i K.' },
  { id: 'lup', name: 'Lubin', grp: 'leg', main: { N: 0, P: 17, K: 17, Mg: 5.5, S: 0 }, side: { N: 0, P: 5, K: 18 }, ratio: 1.4, dy: 2, tip: 'Bez N. Wysokie P i K.' },
] as const;

/** Get crop definition by id. */
export function getSmartCropById(id: string): SmartCropDef | undefined {
  return SMART_CROPS.find(c => c.id === id);
}

/** Get all available crops. */
export function getSmartCrops(): readonly SmartCropDef[] {
  return SMART_CROPS;
}

/**
 * Map a free-text crop name (from farm/field data) to a SmartCropDef.
 * Uses case-insensitive regex matching against common Polish crop names.
 */
const CROP_NAME_MAP: ReadonlyArray<[RegExp, string]> = [
  [/pszenica\s+ozim/i, 'wh_w'],
  [/pszenica\s+jar/i, 'wh_s'],
  [/pszen[zż]yto/i, 'trit'],
  [/[zż]yto/i, 'rye'],
  [/j[eę]czmie[nń]\s+ozim/i, 'ba_w'],
  [/j[eę]czmie[nń]\s+browar/i, 'ba_sm'],
  [/j[eę]czmie[nń]\s+jar/i, 'ba_sf'],
  [/owies/i, 'oat'],
  [/rzepak/i, 'rape'],
  [/kukurydz/i, 'co_g'],
  [/burak/i, 'sb'],
  [/ziemniak/i, 'po_l'],
  [/groch/i, 'pea'],
  [/bobik/i, 'faba'],
  [/lubin/i, 'lup'],
];

export function matchCropByName(name: string): SmartCropDef | undefined {
  if (!name) return undefined;
  for (const [regex, id] of CROP_NAME_MAP) {
    if (regex.test(name)) return getSmartCropById(id);
  }
  return undefined;
}
