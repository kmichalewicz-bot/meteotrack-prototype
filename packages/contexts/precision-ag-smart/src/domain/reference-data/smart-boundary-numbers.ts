/**
 * Critical threshold tables and content classification for P, K, Mg.
 * Source: JSX calculator (Grzebisz & Szczepaniak, UP Poznan).
 *
 * PC_T = P critical thresholds (mg P2O5/100g) per crop group pk.
 * KC_T = K critical thresholds (mg K2O/100g) per crop group pk and soil.
 * MC_T = Mg critical thresholds (mg Mg × 10 /100g) per soil.
 *
 * PB, KB, MB = boundary arrays for 5-class content classification.
 */
import type { AgronomicSoilCategory } from './types';

// ---------------------------------------------------------------------------
// Critical thresholds (for soil correction calculation)
// ---------------------------------------------------------------------------

/** P critical threshold — depends on crop group pk ('cer' or 'lf'). */
export const P_CRITICAL: Record<'cer' | 'lf', number> = {
  cer: 14,
  lf: 18,
};

/** K critical threshold — depends on crop group pk and soil category. */
export const K_CRITICAL: Record<'cer' | 'lf', Record<AgronomicSoilCategory, number>> = {
  cer: { vl: 7.6, l: 10.1, m: 12.6, h: 15.1 },
  lf: { vl: 12.6, l: 15.1, m: 20.1, h: 25.1 },
};

/** Mg critical threshold (Mg × 10) — depends on soil category. */
export const MG_CRITICAL: Record<AgronomicSoilCategory, number> = {
  vl: 20,
  l: 30,
  m: 50,
  h: 60,
};

// ---------------------------------------------------------------------------
// Content classification boundaries (4 boundaries → 5 classes)
// ---------------------------------------------------------------------------

/** P content boundaries (mg P2O5/100g). Same for all soils. */
export const P_BOUNDARIES: readonly number[] = [5, 10, 15, 20];

/** K content boundaries (mg K2O/100g). Per soil category. */
export const K_BOUNDARIES: Record<AgronomicSoilCategory, readonly number[]> = {
  vl: [2.5, 7.5, 12.5, 17.5],
  l: [5, 10, 15, 20],
  m: [7.5, 12.5, 20, 25],
  h: [10, 15, 25, 30],
};

/** Mg content boundaries (mg Mg/100g). Per soil category. */
export const MG_BOUNDARIES: Record<AgronomicSoilCategory, readonly number[]> = {
  vl: [1, 2, 4, 6],
  l: [2, 3, 5, 7],
  m: [3, 5, 7, 9],
  h: [4, 6, 10, 14],
};

// ---------------------------------------------------------------------------
// Soil correction functions
// ---------------------------------------------------------------------------

/**
 * Calculate P soil correction dose (kg P2O5/ha).
 * If sample P >= critical → 0 (no correction needed).
 * Otherwise: (critical - sampleP) × 30 / 0.75
 */
export function calculatePSoilCorrection(
  sampleP: number,
  cropGroupPk: 'cer' | 'lf',
): number {
  const critical = P_CRITICAL[cropGroupPk];
  if (sampleP >= critical) return 0;
  return ((critical - sampleP) * 30) / 0.75;
}

/**
 * Calculate K soil correction dose (kg K2O/ha).
 * If sample K >= critical → 0.
 * Otherwise: (critical - sampleK) × 30 / 0.9
 */
export function calculateKSoilCorrection(
  sampleK: number,
  soilCategory: AgronomicSoilCategory,
  cropGroupPk: 'cer' | 'lf',
): number {
  const critical = K_CRITICAL[cropGroupPk][soilCategory];
  if (sampleK >= critical) return 0;
  return ((critical - sampleK) * 30) / 0.9;
}

/**
 * Calculate Mg soil correction dose (kg MgO/ha).
 * Note: Mg in sample is in mg/100g, critical is in mg×10.
 * If sampleMg × 10 >= critical → 0.
 * Otherwise: (critical - sampleMg × 10) × 3
 */
export function calculateMgSoilCorrection(
  sampleMg: number,
  soilCategory: AgronomicSoilCategory,
): number {
  const critical = MG_CRITICAL[soilCategory];
  const mgTimes10 = sampleMg * 10;
  if (mgTimes10 >= critical) return 0;
  return (critical - mgTimes10) * 3;
}
