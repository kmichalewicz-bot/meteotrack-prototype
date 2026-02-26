/**
 * Smart Calculation Engine — main fertilization plan calculator.
 *
 * For each soil sample (= 1 zone) calculates:
 *   N, P2O5, K2O, MgO, S final doses (kg/ha) + CaO liming.
 *
 * Algorithm (per sample):
 * 1. Crop uptake: main × yield + side × yield × sideRatio
 * 2. Subtract straw residue credit (P and K only)
 * 3. Subtract organic fertilizer credit (N, P, K, Mg, S — multi-year)
 * 4. Plant requirement = max(0, uptake - credits)
 * 5. Soil correction P: if sampleP < critical → (critical - sampleP) × 30 / 0.75
 * 6. Soil correction K: if sampleK < critical → (critical - sampleK) × 30 / 0.9
 * 7. Soil correction Mg: if sampleMg×10 < critical → (critical - sampleMg×10) × 3
 * 8. Final doses: max(0, plantReq + soilCorrection). N and S have no soil correction.
 * 9. Liming: classifySmartLiming(soilCategory, pH) → CaO + d1/d2
 * 10. Field summary: arithmetic average of all sample doses.
 */
import type { AgronomicSoilCategory } from '../reference-data/types';
import { CROP_GROUP_PK } from '../reference-data/types';
import { getSmartCropById, type SmartCropDef } from '../reference-data/smart-crops';
import { calculateStrawCredit } from '../reference-data/straw-residues';
import { calculateOrganicCredit, type OrganicFertilizerDef } from '../reference-data/smart-organic-fertilizers';
import {
  calculatePSoilCorrection,
  calculateKSoilCorrection,
  calculateMgSoilCorrection,
} from '../reference-data/smart-boundary-numbers';
import { classifySmartLiming, type LimingResult } from '../reference-data/smart-liming';
import { UnsupportedCropError, NoSamplesError } from '../errors';

// ---------------------------------------------------------------------------
// Input types
// ---------------------------------------------------------------------------

export interface SmartSoilSampleInput {
  id: string;
  /** P2O5 content (mg/100g) */
  P: number;
  /** K2O content (mg/100g) */
  K: number;
  /** Mg content (mg/100g) */
  Mg: number;
  /** pH in KCl */
  pH: number;
  /** Soil category for this sample */
  soilCategory: AgronomicSoilCategory;
}

export interface StrawInput {
  type: string;      // straw type id
  amount: number;    // t/ha
}

export interface OrganicInput {
  fertilizer: OrganicFertilizerDef;
  dose: number;      // t/ha or m3/ha
  year: 1 | 2 | 3;   // which year of utilization
}

export interface SmartCalculationParams {
  cropId: string;
  plannedYield: number;
  samples: SmartSoilSampleInput[];
  straw?: StrawInput;
  organic?: OrganicInput;
}

// ---------------------------------------------------------------------------
// Result types
// ---------------------------------------------------------------------------

export interface SmartSampleResult {
  sampleId: string;
  soilCategory: AgronomicSoilCategory;
  pH: number;

  // Uptake (kg/ha)
  uptake: { N: number; P: number; K: number; Mg: number; S: number };

  // Credits (kg/ha)
  strawCredit: { P: number; K: number };
  organicCredit: { N: number; P: number; K: number; Mg: number; S: number };

  // Plant requirement after credits
  plantReq: { N: number; P: number; K: number; Mg: number; S: number };

  // Soil correction (kg/ha)
  soilCorrection: { P: number; K: number; Mg: number };

  // Final doses (kg/ha)
  finalDose: { N: number; P2O5: number; K2O: number; MgO: number; S: number };

  // Liming
  liming: LimingResult;
}

export interface SmartFieldSummary {
  N: number;
  P2O5: number;
  K2O: number;
  MgO: number;
  S: number;
  CaO: number;
}

export interface SmartFullResult {
  crop: SmartCropDef;
  plannedYield: number;
  sampleResults: SmartSampleResult[];
  fieldSummary: SmartFieldSummary;
}

// ---------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------

export function calculateSmartPlan(params: SmartCalculationParams): SmartFullResult {
  const crop = getSmartCropById(params.cropId);
  if (!crop) throw new UnsupportedCropError(params.cropId);
  if (!params.samples.length) throw new NoSamplesError();

  const pk = CROP_GROUP_PK[crop.grp];

  // Straw credit (shared across all samples)
  const strawCredit = params.straw
    ? calculateStrawCredit(params.straw.type, params.straw.amount)
    : { P: 0, K: 0 };

  // Organic credit (shared across all samples)
  const organicCredit = params.organic
    ? calculateOrganicCredit(params.organic.fertilizer, params.organic.dose, params.organic.year)
    : { N: 0, P: 0, K: 0, Mg: 0, S: 0 };

  // Crop uptake (same for all samples — depends on yield, not soil)
  const uptake = calculateCropUptake(crop, params.plannedYield);

  const sampleResults = params.samples.map((sample): SmartSampleResult => {
    // Plant requirement = uptake - credits
    const plantN = Math.max(0, uptake.N - organicCredit.N);
    const plantP = Math.max(0, uptake.P - strawCredit.P - organicCredit.P);
    const plantK = Math.max(0, uptake.K - strawCredit.K - organicCredit.K);
    const plantMg = Math.max(0, uptake.Mg - organicCredit.Mg);
    const plantS = Math.max(0, uptake.S - organicCredit.S);

    // Soil corrections (per sample)
    const soilP = calculatePSoilCorrection(sample.P, pk);
    const soilK = calculateKSoilCorrection(sample.K, sample.soilCategory, pk);
    const soilMg = calculateMgSoilCorrection(sample.Mg, sample.soilCategory);

    // Final doses
    const finalN = Math.max(0, plantN);
    const finalP = Math.max(0, plantP + soilP);
    const finalK = Math.max(0, plantK + soilK);
    const finalMg = Math.max(0, plantMg + soilMg);
    const finalS = Math.max(0, plantS);

    // Liming
    const liming = classifySmartLiming(sample.soilCategory, sample.pH);

    return {
      sampleId: sample.id,
      soilCategory: sample.soilCategory,
      pH: sample.pH,
      uptake: { ...uptake },
      strawCredit: { ...strawCredit },
      organicCredit: { ...organicCredit },
      plantReq: { N: r2(plantN), P: r2(plantP), K: r2(plantK), Mg: r2(plantMg), S: r2(plantS) },
      soilCorrection: { P: r2(soilP), K: r2(soilK), Mg: r2(soilMg) },
      finalDose: {
        N: r2(finalN),
        P2O5: r2(finalP),
        K2O: r2(finalK),
        MgO: r2(finalMg),
        S: r2(finalS),
      },
      liming,
    };
  });

  const fieldSummary = calculateFieldSummary(sampleResults);

  return {
    crop,
    plannedYield: params.plannedYield,
    sampleResults,
    fieldSummary,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function calculateCropUptake(
  crop: SmartCropDef,
  yield_: number,
): { N: number; P: number; K: number; Mg: number; S: number } {
  const sideYield = yield_ * crop.ratio;
  return {
    N: r2(crop.main.N * yield_ + (crop.side.N ?? 0) * sideYield),
    P: r2(crop.main.P * yield_ + (crop.side.P ?? 0) * sideYield),
    K: r2(crop.main.K * yield_ + (crop.side.K ?? 0) * sideYield),
    Mg: r2(crop.main.Mg * yield_),
    S: r2((crop.main.S ?? 0) * yield_),
  };
}

function calculateFieldSummary(results: SmartSampleResult[]): SmartFieldSummary {
  if (results.length === 0) {
    return { N: 0, P2O5: 0, K2O: 0, MgO: 0, S: 0, CaO: 0 };
  }
  const n = results.length;
  return {
    N: r2(results.reduce((s, r) => s + r.finalDose.N, 0) / n),
    P2O5: r2(results.reduce((s, r) => s + r.finalDose.P2O5, 0) / n),
    K2O: r2(results.reduce((s, r) => s + r.finalDose.K2O, 0) / n),
    MgO: r2(results.reduce((s, r) => s + r.finalDose.MgO, 0) / n),
    S: r2(results.reduce((s, r) => s + r.finalDose.S, 0) / n),
    CaO: r2(results.reduce((s, r) => s + r.liming.dose, 0) / n),
  };
}

function r2(v: number): number {
  return Math.round(v * 100) / 100;
}
