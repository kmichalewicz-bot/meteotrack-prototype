import type { AgronomicSoilCategory } from './types';

export interface NaturalInflow {
  readonly P2O5: number;
  readonly K2O: number;
  readonly MgO: number;
}

export const NATURAL_INFLOW: Record<AgronomicSoilCategory, NaturalInflow> = {
  bardzo_lekka: { P2O5: 5.0, K2O: 15.0, MgO: 8.0 },
  lekka:        { P2O5: 8.0, K2O: 20.0, MgO: 10.0 },
  srednia:      { P2O5: 10.0, K2O: 25.0, MgO: 14.0 },
  ciezka:       { P2O5: 12.0, K2O: 30.0, MgO: 18.0 },
} as const;
