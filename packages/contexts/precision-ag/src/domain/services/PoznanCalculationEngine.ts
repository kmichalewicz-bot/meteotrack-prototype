import type { AgronomicSoilCategory, LabMethod, Nutrient } from '../reference-data/types';
import type { CropUptake } from '../reference-data/crop-nutrient-uptake';
import { getCropById } from '../reference-data/crop-nutrient-uptake';
import { NATURAL_LOSSES } from '../reference-data/natural-losses';
import { NATURAL_INFLOW } from '../reference-data/natural-inflow';
import { BOUNDARY_P_EGNER, BOUNDARY_K_EGNER, BOUNDARY_MG_EGNER, getBoundaryNumber } from '../reference-data/boundary-numbers-egner';
import { BOUNDARY_P_MEHLICH, BOUNDARY_K_MEHLICH, BOUNDARY_MG_MEHLICH } from '../reference-data/boundary-numbers-mehlich';
import { classifyLiming } from '../reference-data/liming-tables';
import { UnsupportedCropError, UnsupportedLabMethodError } from '../errors';
import type { NutrientCalcData } from '../ports/driven/FertilizationPlanRepository';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SoilSampleInput {
  id: string;
  P: number;
  K: number;
  Mg: number;
  pH: number;
  soilCategory: AgronomicSoilCategory;
}

export interface MineralFertilizerInput {
  name: string;
  dose: number;
  N: number;
  P2O5: number;
  K2O: number;
  MgO: number;
}

export interface OrganicFertilizerInput {
  type: string;
  dose: number;
  N: number;
  P2O5: number;
  K2O: number;
  MgO: number;
  utilization: { N: number; P2O5: number; K2O: number; MgO: number };
}

export interface CalculationParams {
  crop: string;
  plannedYield: number;
  labMethod: LabMethod;
  soilCategory: AgronomicSoilCategory;
  yieldCorrections: { P: number; K: number; Mg: number };
  mineralFertilizers: MineralFertilizerInput[];
  organicFertilizers: OrganicFertilizerInput[];
  samples: SoilSampleInput[];
}

export interface SampleCalculationResult {
  sampleId: string;
  P2O5: NutrientCalcData;
  K2O: NutrientCalcData;
  MgO: NutrientCalcData;
  limingDose: number | null;
}

export interface FieldSummary {
  P2O5: number;
  K2O: number;
  MgO: number;
  CaO: number;
}

export interface FullCalculationResult {
  sampleCalculations: SampleCalculationResult[];
  fieldSummary: FieldSummary;
  limingRequirement: { need: string; displayName: string; doseCaOTonPerHa: number } | null;
}

// ---------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------

export function calculateFullPlan(params: CalculationParams): FullCalculationResult {
  const crop = getCropById(params.crop);
  if (!crop) throw new UnsupportedCropError(params.crop);
  if (params.labMethod !== 'egner' && params.labMethod !== 'mehlich_m3') {
    throw new UnsupportedLabMethodError(params.labMethod);
  }

  const mineralInflow = calculateMineralInflow(params.mineralFertilizers);
  const organicInflow = calculateOrganicInflow(params.organicFertilizers);

  const sampleCalculations = params.samples.map(sample => {
    const P2O5 = calculateNutrientDose({
      nutrient: 'P2O5', crop, plannedYield: params.plannedYield,
      soilCategory: sample.soilCategory, labMethod: params.labMethod,
      sampleValue: sample.P, yieldCorrectionPercent: params.yieldCorrections.P,
      mineralInflowKgHa: mineralInflow.P2O5, organicInflowKgHa: organicInflow.P2O5,
    });

    const K2O = calculateNutrientDose({
      nutrient: 'K2O', crop, plannedYield: params.plannedYield,
      soilCategory: sample.soilCategory, labMethod: params.labMethod,
      sampleValue: sample.K, yieldCorrectionPercent: params.yieldCorrections.K,
      mineralInflowKgHa: mineralInflow.K2O, organicInflowKgHa: organicInflow.K2O,
    });

    const MgO = calculateNutrientDose({
      nutrient: 'MgO', crop, plannedYield: params.plannedYield,
      soilCategory: sample.soilCategory, labMethod: params.labMethod,
      sampleValue: sample.Mg, yieldCorrectionPercent: params.yieldCorrections.Mg,
      mineralInflowKgHa: mineralInflow.MgO, organicInflowKgHa: organicInflow.MgO,
    });

    const liming = classifyLiming(sample.soilCategory, sample.pH);

    return {
      sampleId: sample.id,
      P2O5, K2O, MgO,
      limingDose: liming.doseCaOTonPerHa > 0 ? liming.doseCaOTonPerHa : null,
    };
  });

  const fieldSummary = calculateFieldSummary(sampleCalculations);

  const avgPH = params.samples.length > 0
    ? params.samples.reduce((s, sp) => s + sp.pH, 0) / params.samples.length
    : 7.0;
  const overallLiming = classifyLiming(params.soilCategory, avgPH);

  return {
    sampleCalculations,
    fieldSummary,
    limingRequirement: overallLiming.doseCaOTonPerHa > 0 ? overallLiming : null,
  };
}

// ---------------------------------------------------------------------------
// Single nutrient dose calculation (Poznań method)
// ---------------------------------------------------------------------------

interface NutrientDoseParams {
  nutrient: Nutrient;
  crop: CropUptake;
  plannedYield: number;
  soilCategory: AgronomicSoilCategory;
  labMethod: LabMethod;
  sampleValue: number;
  yieldCorrectionPercent: number;
  mineralInflowKgHa: number;
  organicInflowKgHa: number;
}

function calculateNutrientDose(params: NutrientDoseParams): NutrientCalcData {
  const { nutrient, crop, plannedYield, soilCategory, labMethod, sampleValue } = params;

  // Step 1: Base uptake = total uptake × planned yield
  const uptake = crop.total[nutrient] * plannedYield;

  // Step 2: Corrected uptake (yield correction %)
  const correctionFactor = 1 + (params.yieldCorrectionPercent / 100);
  const uptakeCorrected = uptake * correctionFactor;

  // Step 3: Natural losses
  const naturalLosses = NATURAL_LOSSES[soilCategory][nutrient];

  // Step 4: Total demand = corrected uptake + losses
  const totalDemand = uptakeCorrected + naturalLosses;

  // Step 5: Natural inflow
  const naturalInflow = NATURAL_INFLOW[soilCategory][nutrient];

  // Step 6: Fertilizer inflow (mineral + organic)
  const fertilizerInflow = params.mineralInflowKgHa + params.organicInflowKgHa;

  // Step 7: Total inflow
  const totalInflow = naturalInflow + fertilizerInflow;

  // Step 8: Boundary number
  const boundaryNumber = getBoundaryForNutrient(nutrient, soilCategory, labMethod);

  // Step 9: Delta = sampleValue - boundaryNumber
  const delta = sampleValue - boundaryNumber;

  // Step 10: Soil correction % based on delta
  const rawCorrection = delta === 0 ? 0 : -delta * 5;
  const soilCorrectionPercent = Math.max(-50, Math.min(50, rawCorrection));

  // Step 11: Dose before correction = demand - inflow
  const doseBeforeCorrection = Math.max(0, totalDemand - totalInflow);

  // Step 12: Final dose with soil correction
  const doseFinal = Math.max(0, doseBeforeCorrection * (1 + soilCorrectionPercent / 100));

  return {
    uptake: round2(uptake),
    uptakeCorrected: round2(uptakeCorrected),
    naturalLosses: round2(naturalLosses),
    totalDemand: round2(totalDemand),
    naturalInflow: round2(naturalInflow),
    fertilizerInflow: round2(fertilizerInflow),
    totalInflow: round2(totalInflow),
    boundaryNumber: round2(boundaryNumber),
    delta: round2(delta),
    soilCorrectionPercent: round2(soilCorrectionPercent),
    doseBeforeCorrection: round2(doseBeforeCorrection),
    doseFinal: round2(doseFinal),
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getBoundaryForNutrient(
  nutrient: Nutrient,
  soilCategory: AgronomicSoilCategory,
  labMethod: LabMethod,
): number {
  if (labMethod === 'egner') {
    switch (nutrient) {
      case 'P2O5': return getBoundaryNumber(BOUNDARY_P_EGNER[soilCategory]);
      case 'K2O': return getBoundaryNumber(BOUNDARY_K_EGNER[soilCategory]);
      case 'MgO': return getBoundaryNumber(BOUNDARY_MG_EGNER[soilCategory]);
    }
  } else {
    switch (nutrient) {
      case 'P2O5': return getBoundaryNumber(BOUNDARY_P_MEHLICH[soilCategory]);
      case 'K2O': return getBoundaryNumber(BOUNDARY_K_MEHLICH[soilCategory]);
      case 'MgO': return getBoundaryNumber(BOUNDARY_MG_MEHLICH[soilCategory]);
    }
  }
}

function calculateMineralInflow(fertilizers: MineralFertilizerInput[]): Record<Nutrient, number> {
  const result = { P2O5: 0, K2O: 0, MgO: 0 };
  for (const f of fertilizers) {
    result.P2O5 += (f.dose * f.P2O5) / 100;
    result.K2O += (f.dose * f.K2O) / 100;
    result.MgO += (f.dose * f.MgO) / 100;
  }
  return result;
}

function calculateOrganicInflow(fertilizers: OrganicFertilizerInput[]): Record<Nutrient, number> {
  const result = { P2O5: 0, K2O: 0, MgO: 0 };
  for (const f of fertilizers) {
    result.P2O5 += f.dose * f.P2O5 * f.utilization.P2O5;
    result.K2O += f.dose * f.K2O * f.utilization.K2O;
    result.MgO += f.dose * f.MgO * f.utilization.MgO;
  }
  return result;
}

function calculateFieldSummary(calculations: SampleCalculationResult[]): FieldSummary {
  if (calculations.length === 0) return { P2O5: 0, K2O: 0, MgO: 0, CaO: 0 };
  const n = calculations.length;
  return {
    P2O5: round2(calculations.reduce((s, c) => s + c.P2O5.doseFinal, 0) / n),
    K2O: round2(calculations.reduce((s, c) => s + c.K2O.doseFinal, 0) / n),
    MgO: round2(calculations.reduce((s, c) => s + c.MgO.doseFinal, 0) / n),
    CaO: round2(calculations.reduce((s, c) => s + (c.limingDose ?? 0) * 1000, 0) / n),
  };
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}
