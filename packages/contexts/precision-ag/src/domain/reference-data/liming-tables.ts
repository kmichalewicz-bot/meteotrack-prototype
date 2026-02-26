import type { AgronomicSoilCategory } from './types';

export type LimingNeed = 'konieczne' | 'potrzebne' | 'wskazane' | 'ograniczone' | 'zbedne';

export interface LimingClassification {
  readonly need: LimingNeed;
  readonly displayName: string;
  readonly doseCaOTonPerHa: number;
}

interface PHRange {
  readonly min: number;
  readonly max: number;
  readonly need: LimingNeed;
  readonly doseCaOTonPerHa: number;
}

const LIMING_RANGES: Record<AgronomicSoilCategory, ReadonlyArray<PHRange>> = {
  bardzo_lekka: [
    { min: 0, max: 4.0, need: 'konieczne', doseCaOTonPerHa: 1.5 },
    { min: 4.0, max: 4.5, need: 'potrzebne', doseCaOTonPerHa: 1.0 },
    { min: 4.5, max: 5.0, need: 'wskazane', doseCaOTonPerHa: 0.5 },
    { min: 5.0, max: 5.5, need: 'ograniczone', doseCaOTonPerHa: 0 },
    { min: 5.5, max: 14, need: 'zbedne', doseCaOTonPerHa: 0 },
  ],
  lekka: [
    { min: 0, max: 4.5, need: 'konieczne', doseCaOTonPerHa: 2.0 },
    { min: 4.5, max: 5.0, need: 'potrzebne', doseCaOTonPerHa: 1.5 },
    { min: 5.0, max: 5.5, need: 'wskazane', doseCaOTonPerHa: 1.0 },
    { min: 5.5, max: 6.0, need: 'ograniczone', doseCaOTonPerHa: 0 },
    { min: 6.0, max: 14, need: 'zbedne', doseCaOTonPerHa: 0 },
  ],
  srednia: [
    { min: 0, max: 5.0, need: 'konieczne', doseCaOTonPerHa: 3.0 },
    { min: 5.0, max: 5.5, need: 'potrzebne', doseCaOTonPerHa: 2.0 },
    { min: 5.5, max: 6.0, need: 'wskazane', doseCaOTonPerHa: 1.5 },
    { min: 6.0, max: 6.5, need: 'ograniczone', doseCaOTonPerHa: 0 },
    { min: 6.5, max: 14, need: 'zbedne', doseCaOTonPerHa: 0 },
  ],
  ciezka: [
    { min: 0, max: 5.5, need: 'konieczne', doseCaOTonPerHa: 3.5 },
    { min: 5.5, max: 6.0, need: 'potrzebne', doseCaOTonPerHa: 2.5 },
    { min: 6.0, max: 6.5, need: 'wskazane', doseCaOTonPerHa: 2.0 },
    { min: 6.5, max: 7.0, need: 'ograniczone', doseCaOTonPerHa: 0 },
    { min: 7.0, max: 14, need: 'zbedne', doseCaOTonPerHa: 0 },
  ],
};

const LIMING_DISPLAY: Record<LimingNeed, string> = {
  konieczne: 'Konieczne',
  potrzebne: 'Potrzebne',
  wskazane: 'Wskazane',
  ograniczone: 'Ograniczone',
  zbedne: 'Zbędne',
};

export function classifyLiming(
  soilCategory: AgronomicSoilCategory,
  pH: number,
): LimingClassification {
  const ranges = LIMING_RANGES[soilCategory];
  for (const range of ranges) {
    if (pH >= range.min && pH < range.max) {
      return {
        need: range.need,
        displayName: LIMING_DISPLAY[range.need],
        doseCaOTonPerHa: range.doseCaOTonPerHa,
      };
    }
  }
  return { need: 'zbedne', displayName: 'Zbędne', doseCaOTonPerHa: 0 };
}
