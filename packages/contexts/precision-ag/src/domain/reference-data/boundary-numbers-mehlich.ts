import type { AgronomicSoilCategory } from './types';
import type { BoundaryRow } from './boundary-numbers-egner';

/** Boundary numbers for P (Mehlich M3) [mg P/kg soil] */
export const BOUNDARY_P_MEHLICH: Record<AgronomicSoilCategory, BoundaryRow> = {
  bardzo_lekka: { bardzo_niska: 15, niska: 30, srednia: 60, wysoka: 90 },
  lekka:        { bardzo_niska: 20, niska: 45, srednia: 80, wysoka: 120 },
  srednia:      { bardzo_niska: 25, niska: 55, srednia: 100, wysoka: 150 },
  ciezka:       { bardzo_niska: 30, niska: 65, srednia: 120, wysoka: 180 },
} as const;

/** Boundary numbers for K (Mehlich M3) [mg K/kg soil] */
export const BOUNDARY_K_MEHLICH: Record<AgronomicSoilCategory, BoundaryRow> = {
  bardzo_lekka: { bardzo_niska: 30, niska: 60, srednia: 120, wysoka: 180 },
  lekka:        { bardzo_niska: 40, niska: 80, srednia: 150, wysoka: 220 },
  srednia:      { bardzo_niska: 50, niska: 100, srednia: 180, wysoka: 260 },
  ciezka:       { bardzo_niska: 60, niska: 130, srednia: 220, wysoka: 320 },
} as const;

/** Boundary numbers for Mg (Mehlich M3) [mg Mg/kg soil] */
export const BOUNDARY_MG_MEHLICH: Record<AgronomicSoilCategory, BoundaryRow> = {
  bardzo_lekka: { bardzo_niska: 15, niska: 30, srednia: 60, wysoka: 90 },
  lekka:        { bardzo_niska: 20, niska: 45, srednia: 80, wysoka: 120 },
  srednia:      { bardzo_niska: 30, niska: 60, srednia: 100, wysoka: 150 },
  ciezka:       { bardzo_niska: 40, niska: 80, srednia: 130, wysoka: 190 },
} as const;

export { getContentClass, getBoundaryNumber } from './boundary-numbers-egner';
