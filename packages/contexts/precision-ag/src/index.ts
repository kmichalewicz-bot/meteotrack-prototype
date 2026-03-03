/**
 * @meteotrack/ctx-precision-ag
 *
 * VRA/VRS, fertilization plans, editor, machine integrations bounded context.
 * Includes Poznań School (Szczepaniak/Grzebisz) fertilization calculation engine.
 */

// ---------------------------------------------------------------------------
// Domain – Reference Data
// ---------------------------------------------------------------------------
export { CROP_NUTRIENT_UPTAKE, getCropById, getAvailableCrops } from './domain/reference-data/crop-nutrient-uptake';
export type { CropUptake, CropId } from './domain/reference-data/crop-nutrient-uptake';
export { NATURAL_LOSSES } from './domain/reference-data/natural-losses';
export { NATURAL_INFLOW } from './domain/reference-data/natural-inflow';
export { BOUNDARY_P_EGNER, BOUNDARY_K_EGNER, BOUNDARY_MG_EGNER, getContentClass, getBoundaryNumber } from './domain/reference-data/boundary-numbers-egner';
export { BOUNDARY_P_MEHLICH, BOUNDARY_K_MEHLICH, BOUNDARY_MG_MEHLICH } from './domain/reference-data/boundary-numbers-mehlich';
export { classifyLiming } from './domain/reference-data/liming-tables';
export type { LimingNeed, LimingClassification } from './domain/reference-data/liming-tables';
export { ORGANIC_FERTILIZERS, getOrganicFertilizerById } from './domain/reference-data/organic-fertilizers';
export { CONVERSION_FACTORS } from './domain/reference-data/conversion-factors';
export type { AgronomicSoilCategory, LabMethod, Nutrient } from './domain/reference-data/types';

// ---------------------------------------------------------------------------
// Domain – Errors
// ---------------------------------------------------------------------------
export { InvalidSoilSampleError, UnsupportedCropError, UnsupportedLabMethodError, PlanNotFoundError, PlanNotDraftError } from './domain/errors';

// ---------------------------------------------------------------------------
// Domain – Events
// ---------------------------------------------------------------------------
export type { PlanCreatedEvent, PlanCalculatedEvent, PlanApprovedEvent, PrecisionAgEvent } from './domain/events';

// ---------------------------------------------------------------------------
// Domain – Ports
// ---------------------------------------------------------------------------
export type { FertilizationPlanRepository, FertilizationPlanData, NutrientCalcData } from './domain/ports/driven/FertilizationPlanRepository';
export type { CreatePlanCommand, AddSamplesCommand, CalculatePlanCommand, ApprovePlanCommand, UpdateAssumptionsCommand, GetPlanQuery, ListPlansQuery } from './domain/ports/driving';

// ---------------------------------------------------------------------------
// Domain – Services
// ---------------------------------------------------------------------------
export { calculateFullPlan } from './domain/services/PoznanCalculationEngine';
export type { CalculationParams, SoilSampleInput, MineralFertilizerInput, OrganicFertilizerInput, SampleCalculationResult, FieldSummary, FullCalculationResult } from './domain/services/PoznanCalculationEngine';

export { calculateSimpleDosagePlan, DEFAULT_CLASS_MULTIPLIERS } from './domain/services/SimpleDosageCalculator';
export type { SimpleDosagePlanInput, SimpleDosagePlanResult, NutrientDosageInput, NutrientDosageResult, ClassificationMode, StandardNutrient, CustomRange } from './domain/services/SimpleDosageCalculator';

// ---------------------------------------------------------------------------
// Application – Command Handlers
// ---------------------------------------------------------------------------
export { CreatePlanHandler } from './application/commands/CreatePlanHandler';
export { AddSamplesToPlanHandler } from './application/commands/AddSamplesToPlanHandler';
export { CalculatePlanHandler } from './application/commands/CalculatePlanHandler';
export { ApprovePlanHandler } from './application/commands/ApprovePlanHandler';
export { UpdateAssumptionsHandler } from './application/commands/UpdateAssumptionsHandler';

// ---------------------------------------------------------------------------
// Application – Query Handlers
// ---------------------------------------------------------------------------
export { GetPlanHandler } from './application/queries/GetPlanHandler';
export { ListPlansHandler } from './application/queries/ListPlansHandler';
export { GetAvailableCropsHandler } from './application/queries/GetAvailableCropsHandler';

// ---------------------------------------------------------------------------
// Infrastructure – Persistence
// ---------------------------------------------------------------------------
export { FirestorePlanRepository } from './infrastructure/persistence/FirestorePlanRepository';

// ---------------------------------------------------------------------------
// Infrastructure – Cloud Functions
// ---------------------------------------------------------------------------
export { createFertilizationPlan, getFertilizationPlan, listFertilizationPlans, updatePlanAssumptions, approveFertilizationPlan } from './infrastructure/http/planFunctions';
export { addSamplesToPlan, calculateFertilizationPlan } from './infrastructure/http/calculationFunctions';
export { getAvailableCrops as getAvailableCropsFunction, getReferenceData } from './infrastructure/http/referenceFunctions';
