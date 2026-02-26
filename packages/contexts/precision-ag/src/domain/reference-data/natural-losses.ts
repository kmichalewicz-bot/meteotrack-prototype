import type { AgronomicSoilCategory } from './types';

export interface NaturalLosses {
  readonly P2O5: number;
  readonly K2O: number;
  readonly MgO: number;
}

export const NATURAL_LOSSES: Record<AgronomicSoilCategory, NaturalLosses> = {
  bardzo_lekka: { P2O5: 4.0, K2O: 30.0, MgO: 15.0 },
  lekka:        { P2O5: 3.0, K2O: 25.0, MgO: 12.0 },
  srednia:      { P2O5: 2.0, K2O: 20.0, MgO: 10.0 },
  ciezka:       { P2O5: 1.0, K2O: 15.0, MgO: 8.0 },
} as const;
