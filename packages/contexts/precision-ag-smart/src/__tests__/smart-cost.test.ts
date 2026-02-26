import { describe, it, expect } from 'vitest';
import { calculateCosts, type CostCalculationParams, type FertilizerSelection } from '../domain/services/SmartCostEngine';
import { MINERAL_FERTILIZERS } from '../domain/reference-data/smart-mineral-fertilizers';
import { getCropPrice } from '../domain/reference-data/crop-prices';

describe('SmartCostEngine', () => {
  const baseSelections: FertilizerSelection[] = [
    { nutrient: 'N', fertilizerId: 'urea' },
    { nutrient: 'P', fertilizerId: 'sp40' },
    { nutrient: 'K', fertilizerId: 'kcl' },
    { nutrient: 'Mg', fertilizerId: 'kiz' },
    { nutrient: 'S', fertilizerId: 'as' },
  ];

  it('calculates cost for single N fertilizer (urea)', () => {
    const params: CostCalculationParams = {
      demands: { N: 100, P: 0, K: 0, Mg: 0, S: 0 },
      selections: [{ nutrient: 'N', fertilizerId: 'urea' }],
      cropId: 'wh_w',
      plannedYield: 6,
    };
    const result = calculateCosts(params);
    expect(result.items).toHaveLength(1);
    // 100 kg N / 0.46 = 217.39 kg urea. Cost = 0.21739 t * 2200 PLN/t = 478.26
    expect(result.items[0].kgPerHa).toBeCloseTo(217.39, 0);
    expect(result.items[0].costPerHa).toBeCloseTo(478.26, 0);
    expect(result.totalCostPerHa).toBeCloseTo(478.26, 0);
  });

  it('handles cross-nutrient accounting (DAP gives N+P)', () => {
    const params: CostCalculationParams = {
      demands: { N: 50, P: 100, K: 0, Mg: 0, S: 0 },
      selections: [
        { nutrient: 'P', fertilizerId: 'dap' },    // DAP: 18N+46P
        { nutrient: 'N', fertilizerId: 'urea' },
      ],
      cropId: 'wh_w',
      plannedYield: 6,
    };
    const result = calculateCosts(params);
    // P first: 100 kg P / 0.46 = 217.39 kg DAP
    // DAP also provides: 217.39 * 0.18 = 39.13 kg N
    // Remaining N = 50 - 39.13 = 10.87 kg N
    // Urea for remaining: 10.87 / 0.46 = 23.63 kg
    expect(result.items).toHaveLength(2);
    expect(result.items[0].nutrient).toBe('P');
    expect(result.items[0].kgPerHa).toBeCloseTo(217.39, 0);
    expect(result.items[1].nutrient).toBe('N');
    expect(result.items[1].kgPerHa).toBeCloseTo(23.63, 0);
  });

  it('calculates profitability for wheat', () => {
    const params: CostCalculationParams = {
      demands: { N: 195, P: 64, K: 112, Mg: 18, S: 27 },
      selections: baseSelections,
      cropId: 'wh_w',
      plannedYield: 6,
      area: 42,
    };
    const result = calculateCosts(params);
    // Revenue = 680 * 6 = 4080 PLN/ha
    expect(result.revenuePerHa).toBeCloseTo(4080, 0);
    expect(result.revenueField).toBeCloseTo(4080 * 42, 0);
    expect(result.profitPerHa).toBe(result.revenuePerHa - result.totalCostPerHa);
    expect(result.profitField).toBeCloseTo(result.profitPerHa * 42, 0);
    expect(result.profitabilityRatio).toBeGreaterThan(1);
  });

  it('uses custom crop price when provided', () => {
    const params: CostCalculationParams = {
      demands: { N: 100, P: 0, K: 0, Mg: 0, S: 0 },
      selections: [{ nutrient: 'N', fertilizerId: 'urea' }],
      cropId: 'wh_w',
      plannedYield: 6,
      customCropPrice: 1000,
    };
    const result = calculateCosts(params);
    expect(result.revenuePerHa).toBeCloseTo(6000, 0);
  });

  it('uses custom fertilizer price when provided', () => {
    const params: CostCalculationParams = {
      demands: { N: 100, P: 0, K: 0, Mg: 0, S: 0 },
      selections: [{ nutrient: 'N', fertilizerId: 'urea', customPrice: 3000 }],
      cropId: 'wh_w',
      plannedYield: 6,
    };
    const result = calculateCosts(params);
    // 217.39 kg * 3000/1000 = 652.17 PLN/ha
    expect(result.items[0].costPerHa).toBeCloseTo(652.17, 0);
  });

  it('skips nutrient with zero demand', () => {
    const params: CostCalculationParams = {
      demands: { N: 0, P: 100, K: 0, Mg: 0, S: 0 },
      selections: baseSelections,
      cropId: 'wh_w',
      plannedYield: 6,
    };
    const result = calculateCosts(params);
    // Only P should be in items
    expect(result.items).toHaveLength(1);
    expect(result.items[0].nutrient).toBe('P');
  });
});

describe('Crop prices', () => {
  it('returns correct price for known crops', () => {
    expect(getCropPrice('wh_w')).toBe(680);
    expect(getCropPrice('rape')).toBe(1900);
  });

  it('returns 0 for unknown crop', () => {
    expect(getCropPrice('unknown')).toBe(0);
  });
});
