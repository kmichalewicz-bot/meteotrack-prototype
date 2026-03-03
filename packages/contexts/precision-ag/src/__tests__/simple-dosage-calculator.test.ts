import { describe, it, expect } from 'vitest';
import {
  calculateSimpleDosagePlan,
  DEFAULT_CLASS_MULTIPLIERS,
} from '../domain/services/SimpleDosageCalculator';
import type {
  SimpleDosagePlanInput,
  CustomRange,
} from '../domain/services/SimpleDosageCalculator';

describe('SimpleDosageCalculator', () => {
  describe('direct content class mode', () => {
    it('should apply default multiplier for srednia (base dose unchanged)', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          { nutrientName: 'P2O5', baseDoseKgHa: 100, classification: { type: 'direct', contentClass: 'srednia' } },
        ],
      });

      expect(result.nutrients).toHaveLength(1);
      expect(result.nutrients[0].adjustedDoseKgHa).toBe(100);
      expect(result.nutrients[0].classLabel).toBe('srednia');
      expect(result.nutrients[0].multiplier).toBe(1.0);
    });

    it('should increase dose for niska content class (+20%)', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          { nutrientName: 'P2O5', baseDoseKgHa: 100, classification: { type: 'direct', contentClass: 'niska' } },
        ],
      });

      expect(result.nutrients[0].adjustedDoseKgHa).toBe(120);
      expect(result.nutrients[0].multiplier).toBe(1.2);
    });

    it('should increase dose for bardzo_niska content class (+40%)', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          { nutrientName: 'K2O', baseDoseKgHa: 200, classification: { type: 'direct', contentClass: 'bardzo_niska' } },
        ],
      });

      expect(result.nutrients[0].adjustedDoseKgHa).toBe(280);
      expect(result.nutrients[0].multiplier).toBe(1.4);
    });

    it('should reduce dose for wysoka content class (-50%)', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          { nutrientName: 'MgO', baseDoseKgHa: 60, classification: { type: 'direct', contentClass: 'wysoka' } },
        ],
      });

      expect(result.nutrients[0].adjustedDoseKgHa).toBe(30);
      expect(result.nutrients[0].multiplier).toBe(0.5);
    });

    it('should zero dose for bardzo_wysoka content class', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          { nutrientName: 'P2O5', baseDoseKgHa: 150, classification: { type: 'direct', contentClass: 'bardzo_wysoka' } },
        ],
      });

      expect(result.nutrients[0].adjustedDoseKgHa).toBe(0);
      expect(result.nutrients[0].multiplier).toBe(0.0);
    });
  });

  describe('standard boundary classification mode', () => {
    it('should classify P as srednia for value at boundary (Egner, srednia soil)', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          {
            nutrientName: 'P2O5',
            baseDoseKgHa: 80,
            classification: {
              type: 'standard',
              sampleValue: 15, // boundary_P_egner.srednia = 15
              nutrient: 'P2O5',
              soilCategory: 'srednia',
              labMethod: 'egner',
            },
          },
        ],
      });

      expect(result.nutrients[0].classLabel).toBe('srednia');
      expect(result.nutrients[0].adjustedDoseKgHa).toBe(80);
    });

    it('should classify P as niska for low value (Egner, srednia soil)', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          {
            nutrientName: 'P2O5',
            baseDoseKgHa: 80,
            classification: {
              type: 'standard',
              sampleValue: 7, // between bardzo_niska=5 and niska=10
              nutrient: 'P2O5',
              soilCategory: 'srednia',
              labMethod: 'egner',
            },
          },
        ],
      });

      expect(result.nutrients[0].classLabel).toBe('niska');
      expect(result.nutrients[0].adjustedDoseKgHa).toBe(96); // 80 * 1.2
    });

    it('should classify K as bardzo_wysoka for very high value (Mehlich, lekka soil)', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          {
            nutrientName: 'K2O',
            baseDoseKgHa: 120,
            classification: {
              type: 'standard',
              sampleValue: 300, // > wysoka=220 for lekka Mehlich
              nutrient: 'K2O',
              soilCategory: 'lekka',
              labMethod: 'mehlich_m3',
            },
          },
        ],
      });

      expect(result.nutrients[0].classLabel).toBe('bardzo_wysoka');
      expect(result.nutrients[0].adjustedDoseKgHa).toBe(0);
    });
  });

  describe('custom ranges mode', () => {
    const ranges: CustomRange[] = [
      { label: 'bardzo_niski', min: 0, max: 20, multiplier: 1.5 },
      { label: 'niski', min: 20, max: 50, multiplier: 1.2 },
      { label: 'optymalny', min: 50, max: 80, multiplier: 1.0 },
      { label: 'wysoki', min: 80, max: 120, multiplier: 0.6 },
      { label: 'bardzo_wysoki', min: 120, max: Infinity, multiplier: 0.0 },
    ];

    it('should apply custom range multiplier for value in range', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          {
            nutrientName: 'N',
            baseDoseKgHa: 150,
            classification: { type: 'custom_ranges', sampleValue: 35, ranges },
          },
        ],
      });

      expect(result.nutrients[0].classLabel).toBe('niski');
      expect(result.nutrients[0].multiplier).toBe(1.2);
      expect(result.nutrients[0].adjustedDoseKgHa).toBe(180); // 150 * 1.2
    });

    it('should match optimal range', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          {
            nutrientName: 'N',
            baseDoseKgHa: 150,
            classification: { type: 'custom_ranges', sampleValue: 65, ranges },
          },
        ],
      });

      expect(result.nutrients[0].classLabel).toBe('optymalny');
      expect(result.nutrients[0].adjustedDoseKgHa).toBe(150);
    });

    it('should match last range for values above max', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          {
            nutrientName: 'N',
            baseDoseKgHa: 150,
            classification: { type: 'custom_ranges', sampleValue: 200, ranges },
          },
        ],
      });

      expect(result.nutrients[0].classLabel).toBe('bardzo_wysoki');
      expect(result.nutrients[0].adjustedDoseKgHa).toBe(0);
    });

    it('should fallback to multiplier 1.0 when no range matches', () => {
      const narrowRanges: CustomRange[] = [
        { label: 'niski', min: 10, max: 20, multiplier: 1.5 },
      ];

      const result = calculateSimpleDosagePlan({
        nutrients: [
          {
            nutrientName: 'S',
            baseDoseKgHa: 40,
            classification: { type: 'custom_ranges', sampleValue: 5, ranges: narrowRanges },
          },
        ],
      });

      expect(result.nutrients[0].classLabel).toBe('brak_klasyfikacji');
      expect(result.nutrients[0].multiplier).toBe(1.0);
      expect(result.nutrients[0].adjustedDoseKgHa).toBe(40);
    });
  });

  describe('multi-nutrient plan', () => {
    it('should calculate doses for multiple nutrients independently', () => {
      const result = calculateSimpleDosagePlan({
        fieldName: 'Pole nr 3',
        nutrients: [
          { nutrientName: 'P2O5', baseDoseKgHa: 80, classification: { type: 'direct', contentClass: 'niska' } },
          { nutrientName: 'K2O', baseDoseKgHa: 120, classification: { type: 'direct', contentClass: 'srednia' } },
          { nutrientName: 'MgO', baseDoseKgHa: 40, classification: { type: 'direct', contentClass: 'wysoka' } },
        ],
      });

      expect(result.fieldName).toBe('Pole nr 3');
      expect(result.nutrients).toHaveLength(3);
      expect(result.nutrients[0].adjustedDoseKgHa).toBe(96);  // 80 * 1.2
      expect(result.nutrients[1].adjustedDoseKgHa).toBe(120); // 120 * 1.0
      expect(result.nutrients[2].adjustedDoseKgHa).toBe(20);  // 40 * 0.5
    });

    it('should support mixed classification modes across nutrients', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          {
            nutrientName: 'P2O5',
            baseDoseKgHa: 80,
            classification: { type: 'direct', contentClass: 'niska' },
          },
          {
            nutrientName: 'K2O',
            baseDoseKgHa: 120,
            classification: {
              type: 'standard',
              sampleValue: 18,
              nutrient: 'K2O',
              soilCategory: 'srednia',
              labMethod: 'egner',
            },
          },
          {
            nutrientName: 'N',
            baseDoseKgHa: 150,
            classification: {
              type: 'custom_ranges',
              sampleValue: 45,
              ranges: [
                { label: 'niski', min: 0, max: 30, multiplier: 1.3 },
                { label: 'sredni', min: 30, max: 60, multiplier: 1.0 },
                { label: 'wysoki', min: 60, max: Infinity, multiplier: 0.7 },
              ],
            },
          },
        ],
      });

      expect(result.nutrients).toHaveLength(3);
      expect(result.nutrients[0].classLabel).toBe('niska');
      expect(result.nutrients[0].adjustedDoseKgHa).toBe(96);
      // K=18, boundary K Egner srednia: srednia=18, so 18<=18 => srednia
      expect(result.nutrients[1].classLabel).toBe('srednia');
      expect(result.nutrients[1].adjustedDoseKgHa).toBe(120);
      // N=45, in range 30-60 => sredni
      expect(result.nutrients[2].classLabel).toBe('sredni');
      expect(result.nutrients[2].adjustedDoseKgHa).toBe(150);
    });
  });

  describe('custom class multipliers override', () => {
    it('should use custom multipliers when provided', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          { nutrientName: 'P2O5', baseDoseKgHa: 100, classification: { type: 'direct', contentClass: 'niska' } },
        ],
        classMultipliers: { niska: 1.5 },
      });

      expect(result.nutrients[0].multiplier).toBe(1.5);
      expect(result.nutrients[0].adjustedDoseKgHa).toBe(150);
    });
  });

  describe('default multipliers', () => {
    it('should have correct default values', () => {
      expect(DEFAULT_CLASS_MULTIPLIERS).toEqual({
        bardzo_niska: 1.4,
        niska: 1.2,
        srednia: 1.0,
        wysoka: 0.5,
        bardzo_wysoka: 0.0,
      });
    });
  });

  describe('edge cases', () => {
    it('should handle zero base dose', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          { nutrientName: 'P2O5', baseDoseKgHa: 0, classification: { type: 'direct', contentClass: 'niska' } },
        ],
      });

      expect(result.nutrients[0].adjustedDoseKgHa).toBe(0);
    });

    it('should never return negative dose', () => {
      const result = calculateSimpleDosagePlan({
        nutrients: [
          {
            nutrientName: 'N',
            baseDoseKgHa: 100,
            classification: {
              type: 'custom_ranges',
              sampleValue: 50,
              ranges: [{ label: 'nadmiar', min: 0, max: 100, multiplier: -0.5 }],
            },
          },
        ],
      });

      expect(result.nutrients[0].adjustedDoseKgHa).toBe(0);
    });

    it('should handle empty nutrients array', () => {
      const result = calculateSimpleDosagePlan({ nutrients: [] });
      expect(result.nutrients).toHaveLength(0);
    });
  });
});
