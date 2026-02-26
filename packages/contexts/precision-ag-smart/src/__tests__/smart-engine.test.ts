import { describe, it, expect } from 'vitest';
import {
  calculateSmartPlan,
  type SmartCalculationParams,
  type SmartSoilSampleInput,
} from '../domain/services/SmartCalculationEngine';
import { calculateStrawCredit } from '../domain/reference-data/straw-residues';
import { calculateOrganicCredit, ORGANIC_FERTILIZERS } from '../domain/reference-data/smart-organic-fertilizers';
import { classifySmartLiming } from '../domain/reference-data/smart-liming';
import {
  calculatePSoilCorrection,
  calculateKSoilCorrection,
  calculateMgSoilCorrection,
} from '../domain/reference-data/smart-boundary-numbers';
import { classifyContent } from '../domain/reference-data/types';
import { UnsupportedCropError, NoSamplesError } from '../domain/errors';

// ---------------------------------------------------------------------------
// Helper: standard sample
// ---------------------------------------------------------------------------
const baseSample: SmartSoilSampleInput = {
  id: 'sp-1',
  P: 10,     // mg P2O5/100g
  K: 15,     // mg K2O/100g
  Mg: 5,     // mg Mg/100g
  pH: 5.5,
  soilCategory: 'm',
};

// ---------------------------------------------------------------------------
// SmartCalculationEngine
// ---------------------------------------------------------------------------
describe('SmartCalculationEngine', () => {
  it('throws UnsupportedCropError for unknown crop', () => {
    expect(() =>
      calculateSmartPlan({ cropId: 'unknown_crop', plannedYield: 6, samples: [baseSample] }),
    ).toThrow(UnsupportedCropError);
  });

  it('throws NoSamplesError when no samples provided', () => {
    expect(() =>
      calculateSmartPlan({ cropId: 'wh_w', plannedYield: 6, samples: [] }),
    ).toThrow(NoSamplesError);
  });

  it('calculates correct uptake for winter wheat at 6 t/ha', () => {
    const result = calculateSmartPlan({ cropId: 'wh_w', plannedYield: 6, samples: [baseSample] });
    const uptake = result.sampleResults[0].uptake;
    // main.N * yield + side.N * yield * ratio = 27*6 + 5*6*1.1 = 162 + 33 = 195
    expect(uptake.N).toBeCloseTo(195, 1);
    // main.P * yield + side.P * yield * ratio = 8*6 + 2.5*6*1.1 = 48 + 16.5 = 64.5
    expect(uptake.P).toBeCloseTo(64.5, 1);
    // main.K * yield + side.K * yield * ratio = 5*6 + 12.5*6*1.1 = 30 + 82.5 = 112.5
    expect(uptake.K).toBeCloseTo(112.5, 1);
    // main.Mg * yield = 3*6 = 18
    expect(uptake.Mg).toBeCloseTo(18, 1);
    // main.S * yield = 4.5*6 = 27
    expect(uptake.S).toBeCloseTo(27, 1);
  });

  it('calculates P soil correction when below critical', () => {
    // Cereals: critical P = 14. Sample P = 10.
    // correction = (14 - 10) * 30 / 0.75 = 160
    const result = calculateSmartPlan({ cropId: 'wh_w', plannedYield: 6, samples: [baseSample] });
    expect(result.sampleResults[0].soilCorrection.P).toBeCloseTo(160, 0);
  });

  it('calculates K soil correction for srednia soil, cereals', () => {
    // Cereals, srednia: critical K = 12.6. Sample K = 15.
    // 15 >= 12.6 → no correction
    const result = calculateSmartPlan({ cropId: 'wh_w', plannedYield: 6, samples: [baseSample] });
    expect(result.sampleResults[0].soilCorrection.K).toBe(0);
  });

  it('calculates Mg soil correction', () => {
    // Srednia: critical Mg = 50. Sample Mg = 5. 5*10=50 >= 50 → no correction
    const result = calculateSmartPlan({ cropId: 'wh_w', plannedYield: 6, samples: [baseSample] });
    expect(result.sampleResults[0].soilCorrection.Mg).toBe(0);

    // With low Mg sample
    const lowMgSample = { ...baseSample, Mg: 3 }; // 3*10=30 < 50 → (50-30)*3 = 60
    const result2 = calculateSmartPlan({ cropId: 'wh_w', plannedYield: 6, samples: [lowMgSample] });
    expect(result2.sampleResults[0].soilCorrection.Mg).toBeCloseTo(60, 0);
  });

  it('calculates field summary as average of samples', () => {
    const sample1 = { ...baseSample, id: 'sp-1', P: 10 };
    const sample2 = { ...baseSample, id: 'sp-2', P: 20 }; // P >= 14 → no correction
    const result = calculateSmartPlan({
      cropId: 'wh_w',
      plannedYield: 6,
      samples: [sample1, sample2],
    });
    // sample1 P correction = 160, sample2 P correction = 0
    // Average P2O5 doses should differ
    expect(result.sampleResults[0].finalDose.P2O5).toBeGreaterThan(result.sampleResults[1].finalDose.P2O5);
    expect(result.fieldSummary.P2O5).toBeCloseTo(
      (result.sampleResults[0].finalDose.P2O5 + result.sampleResults[1].finalDose.P2O5) / 2,
      1,
    );
  });

  it('handles straw residue credit', () => {
    const params: SmartCalculationParams = {
      cropId: 'wh_w',
      plannedYield: 6,
      samples: [baseSample],
      straw: { type: 'cereal', amount: 4 },
    };
    const result = calculateSmartPlan(params);
    // cereal straw: P = 4*2*0.2 = 1.6, K = 4*15*0.5 = 30
    expect(result.sampleResults[0].strawCredit.P).toBeCloseTo(1.6, 1);
    expect(result.sampleResults[0].strawCredit.K).toBeCloseTo(30, 1);
  });

  it('handles organic fertilizer credit (year 1)', () => {
    const obornik = ORGANIC_FERTILIZERS.find(f => f.id === 'cat_m')!;
    const params: SmartCalculationParams = {
      cropId: 'wh_w',
      plannedYield: 6,
      samples: [baseSample],
      organic: { fertilizer: obornik, dose: 20, year: 1 },
    };
    const result = calculateSmartPlan(params);
    // N: 5 * 20 * 0.35 = 35
    expect(result.sampleResults[0].organicCredit.N).toBeCloseTo(35, 1);
    // P: 3.5 * 20 * 0.7 = 49
    expect(result.sampleResults[0].organicCredit.P).toBeCloseTo(49, 1);
    // K: 6.5 * 20 * 0.8 = 104
    expect(result.sampleResults[0].organicCredit.K).toBeCloseTo(104, 1);
  });

  it('N has no soil correction — equals plant requirement', () => {
    const result = calculateSmartPlan({ cropId: 'wh_w', plannedYield: 6, samples: [baseSample] });
    // N final dose = plant requirement (no soil correction for N)
    expect(result.sampleResults[0].finalDose.N).toBe(result.sampleResults[0].plantReq.N);
  });

  it('handles rapeseed (oil crop) with different P/K thresholds', () => {
    // Rapeseed grp='oil' → pk='lf'. P critical = 18 (not 14).
    const result = calculateSmartPlan({ cropId: 'rape', plannedYield: 3.5, samples: [baseSample] });
    // P correction for lf: (18 - 10) * 30 / 0.75 = 320
    expect(result.sampleResults[0].soilCorrection.P).toBeCloseTo(320, 0);
  });
});

// ---------------------------------------------------------------------------
// Reference data unit tests
// ---------------------------------------------------------------------------
describe('Straw credit', () => {
  it('returns zero for none type', () => {
    expect(calculateStrawCredit('none', 5)).toEqual({ P: 0, K: 0 });
  });

  it('calculates rapeseed straw correctly', () => {
    // rapeseed: P = 5 * 0.2 = 1, K = 30 * 0.5 = 15. At 3 t/ha: P=3, K=45
    const c = calculateStrawCredit('rapeseed', 3);
    expect(c.P).toBeCloseTo(3, 2);
    expect(c.K).toBeCloseTo(45, 2);
  });
});

describe('Organic credit', () => {
  it('calculates year 2 with reduced utilization', () => {
    const obornik = ORGANIC_FERTILIZERS.find(f => f.id === 'cat_m')!;
    const credit = calculateOrganicCredit(obornik, 20, 2);
    // N: 5*20*0.12 = 12
    expect(credit.N).toBeCloseTo(12, 1);
    // P: 3.5*20*0.1 = 7
    expect(credit.P).toBeCloseTo(7, 1);
    // K: 6.5*20*0.1 = 13
    expect(credit.K).toBeCloseTo(13, 1);
  });
});

describe('Liming', () => {
  it('returns ok=true when pH is above threshold', () => {
    const r = classifySmartLiming('m', 6.5);
    expect(r.ok).toBe(true);
    expect(r.dose).toBe(0);
  });

  it('returns correct dose for srednia soil at pH 5.5', () => {
    const r = classifySmartLiming('m', 5.5);
    expect(r.ok).toBe(false);
    expect(r.dose).toBeCloseTo(2.4, 1);
  });

  it('returns split doses for heavy soil at low pH', () => {
    const r = classifySmartLiming('h', 4.4);
    expect(r.ok).toBe(false);
    expect(r.d2).toBeGreaterThan(0);
    expect(r.d1 + r.d2).toBeCloseTo(r.dose, 1);
  });
});

describe('Soil corrections', () => {
  it('P correction returns 0 when above critical', () => {
    expect(calculatePSoilCorrection(20, 'cer')).toBe(0);
  });

  it('K correction for lekka soil, lf crops', () => {
    // lf, lekka: critical = 15.1. K = 10. (15.1-10)*30/0.9 = 170
    expect(calculateKSoilCorrection(10, 'l', 'lf')).toBeCloseTo(170, 0);
  });

  it('Mg correction for ciezka soil', () => {
    // ciezka: critical = 60. Mg = 4. 4*10=40 < 60. (60-40)*3 = 60
    expect(calculateMgSoilCorrection(4, 'h')).toBeCloseTo(60, 0);
  });
});

describe('Content classification', () => {
  it('classifies P correctly', () => {
    expect(classifyContent(3, [5, 10, 15, 20])).toBe(0);  // B. niska
    expect(classifyContent(7, [5, 10, 15, 20])).toBe(1);  // Niska
    expect(classifyContent(12, [5, 10, 15, 20])).toBe(2); // Srednia
    expect(classifyContent(18, [5, 10, 15, 20])).toBe(3); // Wysoka
    expect(classifyContent(25, [5, 10, 15, 20])).toBe(4); // B. wysoka
  });
});
