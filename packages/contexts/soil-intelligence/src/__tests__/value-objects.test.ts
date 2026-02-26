import { describe, it, expect } from 'vitest';
import { CecClassification } from '../domain/value-objects/CecClassification';
import { SoilHealthScore } from '../domain/value-objects/SoilHealthScore';
import { CationSaturation } from '../domain/value-objects/CationSaturation';
import { DeviationFromIdeal } from '../domain/value-objects/DeviationFromIdeal';
import {
  ALL_PERFECT_SCORES,
  ALL_ZERO_SCORES,
  OPTIMAL_BCSR_CATIONS,
  MOCK_DATA_CATIONS,
} from './fixtures';

describe('CecClassification', () => {
  describe('fromCecValue()', () => {
    it('classifies CEC 0 as very_low', () => {
      const c = CecClassification.fromCecValue(0);
      expect(c.cecClass).toBe('very_low');
      expect(c.polishLabel).toBe('Bardzo niska');
    });

    it('classifies CEC 4.9 as very_low (just below 5)', () => {
      expect(CecClassification.fromCecValue(4.9).cecClass).toBe('very_low');
    });

    it('classifies CEC 5.0 as low (boundary: 5 is NOT < 5)', () => {
      expect(CecClassification.fromCecValue(5.0).cecClass).toBe('low');
    });

    it('classifies CEC 9.9 as low', () => {
      expect(CecClassification.fromCecValue(9.9).cecClass).toBe('low');
    });

    it('classifies CEC 10.0 as medium', () => {
      const c = CecClassification.fromCecValue(10.0);
      expect(c.cecClass).toBe('medium');
      expect(c.polishLabel).toBe('Średnia');
    });

    it('classifies CEC 14.9 as medium', () => {
      expect(CecClassification.fromCecValue(14.9).cecClass).toBe('medium');
    });

    it('classifies CEC 15.0 as high', () => {
      const c = CecClassification.fromCecValue(15.0);
      expect(c.cecClass).toBe('high');
      expect(c.polishLabel).toBe('Wysoka');
    });

    it('classifies CEC 24.9 as high', () => {
      expect(CecClassification.fromCecValue(24.9).cecClass).toBe('high');
    });

    it('classifies CEC 25.0 as very_high', () => {
      const c = CecClassification.fromCecValue(25.0);
      expect(c.cecClass).toBe('very_high');
      expect(c.polishLabel).toBe('Bardzo wysoka');
    });

    it('classifies CEC 50.0 as very_high', () => {
      expect(CecClassification.fromCecValue(50.0).cecClass).toBe('very_high');
    });

    it('provides non-empty colorHex for each class', () => {
      const classes = [0, 5, 10, 15, 25];
      for (const cec of classes) {
        const c = CecClassification.fromCecValue(cec);
        expect(c.colorHex).toMatch(/^#[0-9A-Fa-f]{6}$/);
      }
    });

    it('provides non-empty managementImplication for each class', () => {
      const classes = [0, 5, 10, 15, 25];
      for (const cec of classes) {
        const c = CecClassification.fromCecValue(cec);
        expect(c.managementImplication.length).toBeGreaterThan(10);
      }
    });

    it('preserves cecValue in the result', () => {
      const c = CecClassification.fromCecValue(11.85);
      expect(c.cecValue).toBe(11.85);
    });
  });
});

describe('SoilHealthScore', () => {
  describe('compute()', () => {
    it('all perfect scores -> 100, grade A', () => {
      const score = SoilHealthScore.compute(ALL_PERFECT_SCORES);
      expect(score.numericScore).toBe(100);
      expect(score.grade).toBe('A');
      expect(score.polishLabel).toBe('Doskonała');
    });

    it('all zero scores -> 0, grade E', () => {
      const score = SoilHealthScore.compute(ALL_ZERO_SCORES);
      expect(score.numericScore).toBe(0);
      expect(score.grade).toBe('E');
    });

    it('computes weighted average correctly', () => {
      const score = SoilHealthScore.compute({
        cecBalanceScore: 38,
        phOptimalityScore: 82,
        macronutrientScore: 65,
        organicMatterScore: 52,
        spatialUniformityScore: 28,
        trendScore: 50,
      });
      expect(score.numericScore).toBe(55);
      expect(score.grade).toBe('C');
    });

    it('grade boundaries: 85 -> A, 84 -> B', () => {
      expect(SoilHealthScore.compute({
        cecBalanceScore: 85, phOptimalityScore: 85, macronutrientScore: 85,
        organicMatterScore: 85, spatialUniformityScore: 85, trendScore: 85,
      }).grade).toBe('A');

      expect(SoilHealthScore.compute({
        cecBalanceScore: 84, phOptimalityScore: 84, macronutrientScore: 84,
        organicMatterScore: 84, spatialUniformityScore: 84, trendScore: 84,
      }).grade).toBe('B');
    });

    it('grade boundaries: 70 -> B, 69 -> C', () => {
      expect(SoilHealthScore.compute({
        cecBalanceScore: 70, phOptimalityScore: 70, macronutrientScore: 70,
        organicMatterScore: 70, spatialUniformityScore: 70, trendScore: 70,
      }).grade).toBe('B');

      expect(SoilHealthScore.compute({
        cecBalanceScore: 69, phOptimalityScore: 69, macronutrientScore: 69,
        organicMatterScore: 69, spatialUniformityScore: 69, trendScore: 69,
      }).grade).toBe('C');
    });

    it('grade boundaries: 50 -> C, 30 -> D, 29 -> E', () => {
      expect(SoilHealthScore.compute({
        cecBalanceScore: 50, phOptimalityScore: 50, macronutrientScore: 50,
        organicMatterScore: 50, spatialUniformityScore: 50, trendScore: 50,
      }).grade).toBe('C');

      expect(SoilHealthScore.compute({
        cecBalanceScore: 30, phOptimalityScore: 30, macronutrientScore: 30,
        organicMatterScore: 30, spatialUniformityScore: 30, trendScore: 30,
      }).grade).toBe('D');

      expect(SoilHealthScore.compute({
        cecBalanceScore: 29, phOptimalityScore: 29, macronutrientScore: 29,
        organicMatterScore: 29, spatialUniformityScore: 29, trendScore: 29,
      }).grade).toBe('E');
    });

    it('throws ValidationError if sub-score < 0', () => {
      expect(() => SoilHealthScore.compute({
        ...ALL_PERFECT_SCORES, cecBalanceScore: -1,
      })).toThrow('All sub-scores must be between 0 and 100');
    });

    it('throws ValidationError if sub-score > 100', () => {
      expect(() => SoilHealthScore.compute({
        ...ALL_PERFECT_SCORES, phOptimalityScore: 101,
      })).toThrow('All sub-scores must be between 0 and 100');
    });

    it('regionalPercentile defaults to null', () => {
      const score = SoilHealthScore.compute(ALL_PERFECT_SCORES);
      expect(score.regionalPercentile).toBeNull();
    });

    it('accepts regionalPercentile when provided', () => {
      const score = SoilHealthScore.compute({ ...ALL_PERFECT_SCORES, regionalPercentile: 72 });
      expect(score.regionalPercentile).toBe(72);
    });
  });
});

describe('CationSaturation', () => {
  describe('create()', () => {
    it('creates with valid optimal cations', () => {
      const cs = CationSaturation.create(OPTIMAL_BCSR_CATIONS);
      expect(cs.calciumPct).toBe(65);
      expect(cs.magnesiumPct).toBe(15);
      expect(cs.potassiumPct).toBe(3.5);
      expect(cs.sodiumPct).toBe(1.5);
    });

    it('computes totalBaseSaturationPct correctly', () => {
      const cs = CationSaturation.create(OPTIMAL_BCSR_CATIONS);
      expect(cs.totalBaseSaturationPct).toBe(85);
    });

    it('computes hydrogenPct as 100 - total', () => {
      const cs = CationSaturation.create(OPTIMAL_BCSR_CATIONS);
      expect(cs.hydrogenPct).toBe(15);
    });

    it('hydrogenPct is 0 when sum is 100', () => {
      const cs = CationSaturation.create({
        calciumPct: 80, magnesiumPct: 10, potassiumPct: 5, sodiumPct: 5,
      });
      expect(cs.hydrogenPct).toBe(0);
    });

    it('throws if calciumPct < 0', () => {
      expect(() => CationSaturation.create({
        ...OPTIMAL_BCSR_CATIONS, calciumPct: -1,
      })).toThrow('calciumPct must be between 0 and 100');
    });

    it('throws if magnesiumPct > 100', () => {
      expect(() => CationSaturation.create({
        ...OPTIMAL_BCSR_CATIONS, magnesiumPct: 101,
      })).toThrow('magnesiumPct must be between 0 and 100');
    });

    it('throws if sum > 100', () => {
      expect(() => CationSaturation.create({
        calciumPct: 70, magnesiumPct: 20, potassiumPct: 8, sodiumPct: 5,
      })).toThrow('cannot exceed 100%');
    });
  });

  describe('deviationsFromIdeal()', () => {
    it('returns 4 deviations for BCSR framework', () => {
      const cs = CationSaturation.create(OPTIMAL_BCSR_CATIONS);
      const devs = cs.deviationsFromIdeal('bcsr');
      expect(devs).toHaveLength(4);
      expect(devs.map((d) => d.parameter)).toEqual(['Ca', 'Mg', 'K', 'Na']);
    });

    it('all optimal with ideal BCSR cations', () => {
      const cs = CationSaturation.create(OPTIMAL_BCSR_CATIONS);
      const devs = cs.deviationsFromIdeal('bcsr');
      for (const d of devs) {
        expect(d.severity).toBe('optimal');
        expect(d.deviationPct).toBe(0);
      }
    });

    it('detects severe Ca excess with mock data cations', () => {
      const cs = CationSaturation.create(MOCK_DATA_CATIONS);
      const devs = cs.deviationsFromIdeal('bcsr');
      const ca = devs.find((d) => d.parameter === 'Ca')!;
      expect(ca.severity).toBe('severe');
      expect(ca.deviationPct).toBe(19.9);
    });

    it('detects Mg deficiency with mock data cations', () => {
      const cs = CationSaturation.create(MOCK_DATA_CATIONS);
      const devs = cs.deviationsFromIdeal('bcsr');
      const mg = devs.find((d) => d.parameter === 'Mg')!;
      expect(mg.deviationPct).toBe(-2.6);
      expect(mg.severity).toBe('moderate');
    });
  });
});

describe('DeviationFromIdeal', () => {
  describe('create()', () => {
    it('in-range value -> optimal, deviationPct = 0', () => {
      const d = DeviationFromIdeal.create({
        parameter: 'Ca', actualPct: 65, idealMinPct: 60, idealMaxPct: 70,
      });
      expect(d.severity).toBe('optimal');
      expect(d.deviationPct).toBe(0);
    });

    it('below range -> negative deviationPct', () => {
      const d = DeviationFromIdeal.create({
        parameter: 'Mg', actualPct: 7.4, idealMinPct: 10, idealMaxPct: 20,
      });
      expect(d.deviationPct).toBe(-2.6);
      expect(d.severity).toBe('moderate');
    });

    it('above range -> positive deviationPct', () => {
      const d = DeviationFromIdeal.create({
        parameter: 'Ca', actualPct: 89.9, idealMinPct: 60, idealMaxPct: 70,
      });
      expect(d.deviationPct).toBe(19.9);
      expect(d.severity).toBe('severe');
    });

    it('minor deviation: just outside range by small amount', () => {
      const d = DeviationFromIdeal.create({
        parameter: 'K', actualPct: 1.5, idealMinPct: 2, idealMaxPct: 5,
      });
      expect(d.severity).toBe('minor');
    });

    it('financial impact is null for optimal', () => {
      const d = DeviationFromIdeal.create({
        parameter: 'Ca', actualPct: 65, idealMinPct: 60, idealMaxPct: 70,
      });
      expect(d.financialImpactPlnPerHa).toBeNull();
    });

    it('financial impact is non-null for non-optimal', () => {
      const d = DeviationFromIdeal.create({
        parameter: 'Mg', actualPct: 7.4, idealMinPct: 10, idealMaxPct: 20,
      });
      expect(d.financialImpactPlnPerHa).not.toBeNull();
      expect(d.financialImpactPlnPerHa!).toBeGreaterThan(0);
    });

    it('severe deviation has higher financial impact than minor', () => {
      const minor = DeviationFromIdeal.create({
        parameter: 'Mg', actualPct: 9.5, idealMinPct: 10, idealMaxPct: 20,
      });
      const severe = DeviationFromIdeal.create({
        parameter: 'Mg', actualPct: 1, idealMinPct: 10, idealMaxPct: 20,
      });
      if (minor.financialImpactPlnPerHa != null && severe.financialImpactPlnPerHa != null) {
        expect(severe.financialImpactPlnPerHa).toBeGreaterThan(minor.financialImpactPlnPerHa);
      }
    });
  });
});
