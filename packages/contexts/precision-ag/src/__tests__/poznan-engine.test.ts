import { describe, it, expect } from 'vitest';
import { calculateFullPlan } from '../domain/services/PoznanCalculationEngine';
import { getCropById, getAvailableCrops } from '../domain/reference-data/crop-nutrient-uptake';
import { classifyLiming } from '../domain/reference-data/liming-tables';
import { getContentClass, BOUNDARY_P_EGNER } from '../domain/reference-data/boundary-numbers-egner';

describe('PoznanCalculationEngine', () => {
  describe('calculateFullPlan', () => {
    it('should calculate doses for pszenica ozima, 8 t/ha, Egner, srednia soil', () => {
      const result = calculateFullPlan({
        crop: 'pszenica_ozima',
        plannedYield: 8,
        labMethod: 'egner',
        soilCategory: 'srednia',
        yieldCorrections: { P: 0, K: 0, Mg: 0 },
        mineralFertilizers: [],
        organicFertilizers: [],
        samples: [
          { id: '1', P: 15, K: 18, Mg: 6, pH: 6.5, soilCategory: 'srednia' },
        ],
      });

      expect(result.sampleCalculations).toHaveLength(1);
      const calc = result.sampleCalculations[0];

      // P2O5: uptake = 10.8 * 8 = 86.4
      expect(calc.P2O5.uptake).toBe(86.4);
      // Natural losses for srednia P2O5 = 2.0
      expect(calc.P2O5.naturalLosses).toBe(2);
      // Total demand = 86.4 + 2 = 88.4
      expect(calc.P2O5.totalDemand).toBe(88.4);
      // Natural inflow for srednia P2O5 = 10.0
      expect(calc.P2O5.naturalInflow).toBe(10);
      // Boundary for P Egner srednia = 15
      expect(calc.P2O5.boundaryNumber).toBe(15);
      // Delta = 15 - 15 = 0
      expect(calc.P2O5.delta).toBe(0);
      // Soil correction = 0%
      expect(calc.P2O5.soilCorrectionPercent).toBe(0);
      // Dose before correction = 88.4 - 10 = 78.4
      expect(calc.P2O5.doseBeforeCorrection).toBe(78.4);
      // Final dose = 78.4 * 1.0 = 78.4
      expect(calc.P2O5.doseFinal).toBe(78.4);

      // K2O: uptake = 18.5 * 8 = 148
      expect(calc.K2O.uptake).toBe(148);

      // MgO: uptake = 3.5 * 8 = 28
      expect(calc.MgO.uptake).toBe(28);

      // Field summary should equal the single sample
      expect(result.fieldSummary.P2O5).toBe(78.4);
    });

    it('should apply soil correction when sample differs from boundary', () => {
      const result = calculateFullPlan({
        crop: 'pszenica_ozima',
        plannedYield: 8,
        labMethod: 'egner',
        soilCategory: 'srednia',
        yieldCorrections: { P: 0, K: 0, Mg: 0 },
        mineralFertilizers: [],
        organicFertilizers: [],
        samples: [
          { id: '1', P: 10, K: 18, Mg: 6, pH: 6.0, soilCategory: 'srednia' },
        ],
      });

      const p = result.sampleCalculations[0].P2O5;
      // Delta = 10 - 15 = -5
      expect(p.delta).toBe(-5);
      // Correction = -(-5) * 5 = 25%
      expect(p.soilCorrectionPercent).toBe(25);
      // Final = 78.4 * 1.25 = 98
      expect(p.doseFinal).toBe(98);
    });

    it('should cap soil correction at ±50%', () => {
      const result = calculateFullPlan({
        crop: 'pszenica_ozima',
        plannedYield: 8,
        labMethod: 'egner',
        soilCategory: 'srednia',
        yieldCorrections: { P: 0, K: 0, Mg: 0 },
        mineralFertilizers: [],
        organicFertilizers: [],
        samples: [
          { id: '1', P: 1, K: 18, Mg: 6, pH: 6.0, soilCategory: 'srednia' },
        ],
      });

      // Delta = 1 - 15 = -14, raw correction = 70%, capped at 50%
      expect(result.sampleCalculations[0].P2O5.soilCorrectionPercent).toBe(50);
    });

    it('should average across multiple samples for field summary', () => {
      const result = calculateFullPlan({
        crop: 'pszenica_ozima',
        plannedYield: 8,
        labMethod: 'egner',
        soilCategory: 'srednia',
        yieldCorrections: { P: 0, K: 0, Mg: 0 },
        mineralFertilizers: [],
        organicFertilizers: [],
        samples: [
          { id: '1', P: 15, K: 18, Mg: 6, pH: 6.5, soilCategory: 'srednia' },
          { id: '2', P: 15, K: 18, Mg: 6, pH: 6.5, soilCategory: 'srednia' },
        ],
      });

      expect(result.sampleCalculations).toHaveLength(2);
      // Both samples identical, so summary should equal individual
      expect(result.fieldSummary.P2O5).toBe(result.sampleCalculations[0].P2O5.doseFinal);
    });

    it('should apply yield correction percentage', () => {
      const result = calculateFullPlan({
        crop: 'pszenica_ozima',
        plannedYield: 8,
        labMethod: 'egner',
        soilCategory: 'srednia',
        yieldCorrections: { P: 10, K: 0, Mg: 0 },
        mineralFertilizers: [],
        organicFertilizers: [],
        samples: [
          { id: '1', P: 15, K: 18, Mg: 6, pH: 6.5, soilCategory: 'srednia' },
        ],
      });

      // Uptake corrected = 86.4 * 1.10 = 95.04
      expect(result.sampleCalculations[0].P2O5.uptakeCorrected).toBe(95.04);
    });

    it('should account for mineral fertilizer inflow', () => {
      const result = calculateFullPlan({
        crop: 'pszenica_ozima',
        plannedYield: 8,
        labMethod: 'egner',
        soilCategory: 'srednia',
        yieldCorrections: { P: 0, K: 0, Mg: 0 },
        mineralFertilizers: [
          { name: 'Superfosfat', dose: 200, N: 0, P2O5: 46, K2O: 0, MgO: 0 },
        ],
        organicFertilizers: [],
        samples: [
          { id: '1', P: 15, K: 18, Mg: 6, pH: 6.5, soilCategory: 'srednia' },
        ],
      });

      // P2O5 mineral inflow = 200 * 46 / 100 = 92 kg/ha
      expect(result.sampleCalculations[0].P2O5.fertilizerInflow).toBe(92);
    });

    it('should calculate with Mehlich M3 method', () => {
      const result = calculateFullPlan({
        crop: 'pszenica_ozima',
        plannedYield: 5,
        labMethod: 'mehlich_m3',
        soilCategory: 'srednia',
        yieldCorrections: { P: 0, K: 0, Mg: 0 },
        mineralFertilizers: [],
        organicFertilizers: [],
        samples: [
          { id: '1', P: 100, K: 180, Mg: 100, pH: 6.0, soilCategory: 'srednia' },
        ],
      });

      // Boundary for P Mehlich srednia = 100
      expect(result.sampleCalculations[0].P2O5.boundaryNumber).toBe(100);
      expect(result.sampleCalculations[0].P2O5.delta).toBe(0);
    });

    it('should throw UnsupportedCropError for unknown crop', () => {
      expect(() => calculateFullPlan({
        crop: 'unknown_crop',
        plannedYield: 8,
        labMethod: 'egner',
        soilCategory: 'srednia',
        yieldCorrections: { P: 0, K: 0, Mg: 0 },
        mineralFertilizers: [],
        organicFertilizers: [],
        samples: [{ id: '1', P: 15, K: 18, Mg: 6, pH: 6.5, soilCategory: 'srednia' }],
      })).toThrow('not supported');
    });

    it('should include liming dose for acidic soil', () => {
      const result = calculateFullPlan({
        crop: 'pszenica_ozima',
        plannedYield: 8,
        labMethod: 'egner',
        soilCategory: 'srednia',
        yieldCorrections: { P: 0, K: 0, Mg: 0 },
        mineralFertilizers: [],
        organicFertilizers: [],
        samples: [
          { id: '1', P: 15, K: 18, Mg: 6, pH: 4.5, soilCategory: 'srednia' },
        ],
      });

      // pH 4.5 on srednia soil = konieczne, dose = 3.0 t CaO/ha
      expect(result.sampleCalculations[0].limingDose).toBe(3.0);
      expect(result.fieldSummary.CaO).toBe(3000); // 3 t → 3000 kg
    });

    it('should not include liming for neutral soil', () => {
      const result = calculateFullPlan({
        crop: 'pszenica_ozima',
        plannedYield: 8,
        labMethod: 'egner',
        soilCategory: 'srednia',
        yieldCorrections: { P: 0, K: 0, Mg: 0 },
        mineralFertilizers: [],
        organicFertilizers: [],
        samples: [
          { id: '1', P: 15, K: 18, Mg: 6, pH: 7.0, soilCategory: 'srednia' },
        ],
      });

      expect(result.sampleCalculations[0].limingDose).toBeNull();
      expect(result.fieldSummary.CaO).toBe(0);
    });
  });

  describe('Reference data', () => {
    it('should have 20 crops available', () => {
      expect(getAvailableCrops()).toHaveLength(20);
    });

    it('should find pszenica ozima', () => {
      const crop = getCropById('pszenica_ozima');
      expect(crop).toBeDefined();
      expect(crop!.name).toBe('Pszenica ozima');
      expect(crop!.total.P2O5).toBe(10.8);
    });

    it('should classify liming correctly', () => {
      expect(classifyLiming('srednia', 4.5).need).toBe('konieczne');
      expect(classifyLiming('srednia', 5.2).need).toBe('potrzebne');
      expect(classifyLiming('srednia', 5.8).need).toBe('wskazane');
      expect(classifyLiming('srednia', 6.2).need).toBe('ograniczone');
      expect(classifyLiming('srednia', 7.0).need).toBe('zbedne');
    });

    it('should determine content class from boundary', () => {
      const boundaries = BOUNDARY_P_EGNER['srednia'];
      expect(getContentClass(3, boundaries)).toBe('bardzo_niska');
      expect(getContentClass(7, boundaries)).toBe('niska');
      expect(getContentClass(12, boundaries)).toBe('srednia');
      expect(getContentClass(18, boundaries)).toBe('wysoka');
      expect(getContentClass(25, boundaries)).toBe('bardzo_wysoka');
    });
  });
});
