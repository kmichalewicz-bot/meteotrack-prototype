/**
 * Granular liming tables for the Smart Fertilization Plan.
 * Source: JSX calculator (Grzebisz & Szczepaniak, UP Poznan).
 *
 * Tables per soil category with per-0.1-pH dosing.
 * Some entries include split doses (d1 + d2 applied 1-2 years apart).
 * Doses in t CaO/ha.
 */
import type { AgronomicSoilCategory } from './types';

export interface LimingEntry {
  /** pH threshold — liming needed when soil pH <= this value */
  pH: number;
  /** Total CaO dose (t/ha) */
  dose: number;
  /** First application dose — if split needed */
  d1?: number;
  /** Second application dose — applied after 1-2 years */
  d2?: number;
}

export interface LimingResult {
  /** Total CaO dose (t/ha). 0 = no liming needed. */
  dose: number;
  /** First split dose (= dose if not split) */
  d1: number;
  /** Second split dose (0 if not split) */
  d2: number;
  /** True if pH is above threshold — no liming needed */
  ok: boolean;
}

const LIMING_TABLES: Record<AgronomicSoilCategory, readonly LimingEntry[]> = {
  vl: [
    { pH: 5.0, dose: 0.2 },
    { pH: 4.9, dose: 0.5 },
    { pH: 4.8, dose: 0.8 },
    { pH: 4.7, dose: 1.0 },
    { pH: 4.6, dose: 1.3 },
    { pH: 4.5, dose: 1.6 },
    { pH: 4.4, dose: 1.8 },
    { pH: 4.3, dose: 2.0 },
    { pH: 4.2, dose: 2.2 },
    { pH: 4.1, dose: 2.4 },
    { pH: 4.0, dose: 2.8 },
    { pH: 3.9, dose: 3.1 },
    { pH: 3.8, dose: 3.4 },
  ],
  l: [
    { pH: 5.5, dose: 0.2 },
    { pH: 5.4, dose: 0.5 },
    { pH: 5.3, dose: 0.9 },
    { pH: 5.2, dose: 1.2 },
    { pH: 5.1, dose: 1.5 },
    { pH: 5.0, dose: 1.8 },
    { pH: 4.9, dose: 2.1 },
    { pH: 4.8, dose: 2.3 },
    { pH: 4.7, dose: 2.6 },
    { pH: 4.6, dose: 2.9 },
    { pH: 4.5, dose: 3.1 },
    { pH: 4.4, dose: 3.4 },
    { pH: 4.3, dose: 4.5, d1: 3.5, d2: 1.0 },
    { pH: 4.2, dose: 4.7, d1: 3.5, d2: 1.2 },
    { pH: 4.1, dose: 5.5, d1: 3.5, d2: 2.0 },
    { pH: 4.0, dose: 5.9, d1: 3.5, d2: 2.4 },
  ],
  m: [
    { pH: 6.0, dose: 0.4 },
    { pH: 5.9, dose: 0.8 },
    { pH: 5.8, dose: 1.2 },
    { pH: 5.7, dose: 1.6 },
    { pH: 5.6, dose: 2.0 },
    { pH: 5.5, dose: 2.4 },
    { pH: 5.4, dose: 2.8 },
    { pH: 5.3, dose: 3.2 },
    { pH: 5.2, dose: 3.6 },
    { pH: 5.1, dose: 3.9 },
    { pH: 5.0, dose: 4.2 },
    { pH: 4.9, dose: 4.4 },
    { pH: 4.8, dose: 4.8 },
    { pH: 4.7, dose: 5.0 },
    { pH: 4.6, dose: 5.4, d1: 5.0, d2: 0.4 },
    { pH: 4.5, dose: 5.8, d1: 5.0, d2: 0.8 },
  ],
  h: [
    { pH: 6.3, dose: 0.2 },
    { pH: 6.2, dose: 0.2 },
    { pH: 6.1, dose: 0.5 },
    { pH: 6.0, dose: 0.8 },
    { pH: 5.9, dose: 1.0 },
    { pH: 5.8, dose: 1.5 },
    { pH: 5.7, dose: 2.0 },
    { pH: 5.6, dose: 2.5 },
    { pH: 5.5, dose: 3.0 },
    { pH: 5.4, dose: 3.5 },
    { pH: 5.3, dose: 3.8 },
    { pH: 5.2, dose: 4.1 },
    { pH: 5.1, dose: 4.5 },
    { pH: 5.0, dose: 4.8 },
    { pH: 4.9, dose: 5.1 },
    { pH: 4.8, dose: 5.4 },
    { pH: 4.7, dose: 5.7 },
    { pH: 4.6, dose: 5.8 },
    { pH: 4.5, dose: 6.0 },
    { pH: 4.4, dose: 7.0, d1: 6.0, d2: 1.0 },
    { pH: 4.3, dose: 7.5, d1: 6.0, d2: 1.5 },
  ],
};

/**
 * Calculate liming requirement based on soil category and pH.
 * Returns dose=0 and ok=true if no liming needed.
 */
export function classifySmartLiming(
  soilCategory: AgronomicSoilCategory,
  pH: number,
): LimingResult {
  const table = LIMING_TABLES[soilCategory];
  if (!table || !table.length) {
    return { dose: 0, d1: 0, d2: 0, ok: true };
  }

  // If pH is above the highest threshold → no liming needed
  if (pH > table[0].pH) {
    return { dose: 0, d1: 0, d2: 0, ok: true };
  }

  // Find the matching entry (closest pH that is >= soil pH)
  let matched = table[table.length - 1]; // default: lowest pH entry
  for (let i = 0; i < table.length; i++) {
    if (pH <= table[i].pH) {
      matched = table[i];
    } else {
      break;
    }
  }

  return {
    dose: matched.dose,
    d1: matched.d1 ?? matched.dose,
    d2: matched.d2 ?? 0,
    ok: false,
  };
}
