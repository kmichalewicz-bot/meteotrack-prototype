import type { AgronomicSoilCategory } from './types';

export type ContentClass = 'bardzo_niska' | 'niska' | 'srednia' | 'wysoka' | 'bardzo_wysoka';

export interface BoundaryRow {
  readonly bardzo_niska: number;
  readonly niska: number;
  readonly srednia: number;
  readonly wysoka: number;
}

/** Boundary numbers for P (Egner) [mg P₂O₅/100g soil] */
export const BOUNDARY_P_EGNER: Record<AgronomicSoilCategory, BoundaryRow> = {
  bardzo_lekka: { bardzo_niska: 2.0, niska: 5.0, srednia: 10.0, wysoka: 15.0 },
  lekka:        { bardzo_niska: 3.0, niska: 8.0, srednia: 13.0, wysoka: 18.0 },
  srednia:      { bardzo_niska: 5.0, niska: 10.0, srednia: 15.0, wysoka: 20.0 },
  ciezka:       { bardzo_niska: 6.0, niska: 12.0, srednia: 18.0, wysoka: 25.0 },
} as const;

/** Boundary numbers for K (Egner) [mg K₂O/100g soil] */
export const BOUNDARY_K_EGNER: Record<AgronomicSoilCategory, BoundaryRow> = {
  bardzo_lekka: { bardzo_niska: 3.0, niska: 7.0, srednia: 12.0, wysoka: 18.0 },
  lekka:        { bardzo_niska: 4.0, niska: 9.0, srednia: 15.0, wysoka: 21.0 },
  srednia:      { bardzo_niska: 5.0, niska: 12.0, srednia: 18.0, wysoka: 25.0 },
  ciezka:       { bardzo_niska: 7.0, niska: 15.0, srednia: 21.0, wysoka: 30.0 },
} as const;

/** Boundary numbers for Mg (Egner) [mg Mg/100g soil] */
export const BOUNDARY_MG_EGNER: Record<AgronomicSoilCategory, BoundaryRow> = {
  bardzo_lekka: { bardzo_niska: 1.0, niska: 2.0, srednia: 4.0, wysoka: 6.0 },
  lekka:        { bardzo_niska: 1.5, niska: 3.0, srednia: 5.0, wysoka: 7.0 },
  srednia:      { bardzo_niska: 2.0, niska: 4.0, srednia: 6.0, wysoka: 9.0 },
  ciezka:       { bardzo_niska: 3.0, niska: 5.0, srednia: 8.0, wysoka: 11.0 },
} as const;

export function getContentClass(value: number, boundaries: BoundaryRow): ContentClass {
  if (value <= boundaries.bardzo_niska) return 'bardzo_niska';
  if (value <= boundaries.niska) return 'niska';
  if (value <= boundaries.srednia) return 'srednia';
  if (value <= boundaries.wysoka) return 'wysoka';
  return 'bardzo_wysoka';
}

export function getBoundaryNumber(boundaries: BoundaryRow): number {
  return boundaries.srednia;
}
