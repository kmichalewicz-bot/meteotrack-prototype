/**
 * Core types for the Smart Fertilization Plan module.
 * Uses a simplified 4-class soil system matching the JSX calculator.
 */

/** Agronomic soil category — 4 classes matching critical threshold tables. */
export type AgronomicSoilCategory = 'vl' | 'l' | 'm' | 'h';

/** Display names for soil categories. */
export const SOIL_CATEGORY_NAMES: Record<AgronomicSoilCategory, string> = {
  vl: 'Bardzo lekka',
  l: 'Lekka',
  m: 'Srednia',
  h: 'Ciezka',
};

/** Crop group — determines critical thresholds for P and K. */
export type CropGroup = 'cer' | 'oil' | 'leg' | 'lf';

/** Crop group display names. */
export const CROP_GROUP_NAMES: Record<CropGroup, string> = {
  cer: 'Zboza',
  oil: 'Oleiste',
  leg: 'Straczkowe',
  lf: 'Okopowe',
};

/**
 * Mapping from crop group to the "pk" threshold key.
 * Cereals use "cer" thresholds, all others use "lf" thresholds.
 */
export const CROP_GROUP_PK: Record<CropGroup, 'cer' | 'lf'> = {
  cer: 'cer',
  oil: 'lf',
  leg: 'lf',
  lf: 'lf',
};

/** The 6 nutrients calculated in the smart module. */
export type SmartNutrient = 'N' | 'P2O5' | 'K2O' | 'MgO' | 'S' | 'CaO';

/** 5-class content classification names and colors. */
export const CONTENT_CLASS_NAMES = ['B. niska', 'Niska', 'Srednia', 'Wysoka', 'B. wysoka'] as const;
export const CONTENT_CLASS_COLORS = ['#c62828', '#e65100', '#f9a825', '#1565c0', '#2e7d32'] as const;
export type ContentClass = 0 | 1 | 2 | 3 | 4;

/** Helper to classify a value against boundary array (4 boundaries → 5 classes). */
export function classifyContent(value: number, boundaries: readonly number[]): ContentClass {
  for (let i = 0; i < boundaries.length; i++) {
    if (value < boundaries[i]) return i as ContentClass;
  }
  return boundaries.length as ContentClass;
}
