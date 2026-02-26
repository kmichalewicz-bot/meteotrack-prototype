/**
 * @meteotrack/ctx-precision-ag-smart
 *
 * Smart Fertilization Plan module — "Inteligentny Plan Nawozenia".
 * Calculates N + P2O5 + K2O + MgO + S + CaO per soil sample zone.
 * Client-side only (no Cloud Functions).
 */

// Reference data
export { type AgronomicSoilCategory, type CropGroup, type SmartNutrient, type ContentClass } from './domain/reference-data/types';
export { SOIL_CATEGORY_NAMES, CROP_GROUP_NAMES, CROP_GROUP_PK, CONTENT_CLASS_NAMES, CONTENT_CLASS_COLORS, classifyContent } from './domain/reference-data/types';

export { type SmartCropDef, SMART_CROPS, getSmartCropById, getSmartCrops, matchCropByName } from './domain/reference-data/smart-crops';

export { type MineralFertilizerDef, MINERAL_FERTILIZERS, getMineralFertilizerById, getFertilizersForNutrient } from './domain/reference-data/smart-mineral-fertilizers';

export { type OrganicFertilizerDef, ORGANIC_FERTILIZERS, ORGANIC_P_UTILIZATION, ORGANIC_K_UTILIZATION, calculateOrganicCredit } from './domain/reference-data/smart-organic-fertilizers';

export { STRAW_TYPES, STRAW_CONTENT, STRAW_UTILIZATION, STRAW_PREDECESSORS, calculateStrawCredit } from './domain/reference-data/straw-residues';

export { type LimingResult, classifySmartLiming } from './domain/reference-data/smart-liming';

export { P_CRITICAL, K_CRITICAL, MG_CRITICAL, P_BOUNDARIES, K_BOUNDARIES, MG_BOUNDARIES, calculatePSoilCorrection, calculateKSoilCorrection, calculateMgSoilCorrection } from './domain/reference-data/smart-boundary-numbers';

export { CROP_PRICES, getCropPrice } from './domain/reference-data/crop-prices';

export { CONVERSION_FACTORS } from './domain/reference-data/conversion-factors';

// Calculation engine
export { type SmartSoilSampleInput, type StrawInput, type OrganicInput, type SmartCalculationParams, type SmartSampleResult, type SmartFieldSummary, type SmartFullResult, calculateSmartPlan } from './domain/services/SmartCalculationEngine';

// Cost engine
export { type FertilizerSelection, type CostCalculationParams, type FertilizerCostItem, type CostResult, calculateCosts } from './domain/services/SmartCostEngine';

// Errors
export { SmartDomainError, UnsupportedCropError, InvalidSampleError, NoSamplesError } from './domain/errors';
