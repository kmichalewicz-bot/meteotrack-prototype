import type { AccountId, PlanId, FarmId, FieldId } from '@meteotrack/shared-kernel';

export interface NutrientCalcData {
  uptake: number;
  uptakeCorrected: number;
  naturalLosses: number;
  totalDemand: number;
  naturalInflow: number;
  fertilizerInflow: number;
  totalInflow: number;
  boundaryNumber: number;
  delta: number;
  soilCorrectionPercent: number;
  doseBeforeCorrection: number;
  doseFinal: number;
}

export interface FertilizationPlanData {
  id: string;
  accountId: string;
  farmId: string;
  fieldId: string;
  season: string;
  labMethod: string;
  crop: string;
  plannedYield: number;
  yieldCorrections: { P: number; K: number; Mg: number };
  soilCategory: string;
  samples: Array<{
    id: string;
    P: number;
    K: number;
    Mg: number;
    pH: number;
    soilCategory: string;
  }>;
  mineralFertilizers: Array<{
    name: string;
    dose: number;
    N: number;
    P2O5: number;
    K2O: number;
    MgO: number;
  }>;
  organicFertilizers: Array<{
    type: string;
    dose: number;
    N: number;
    P2O5: number;
    K2O: number;
    MgO: number;
    utilization: { N: number; P2O5: number; K2O: number; MgO: number };
  }>;
  calculations: Array<{
    sampleId: string;
    P2O5: NutrientCalcData;
    K2O: NutrientCalcData;
    MgO: NutrientCalcData;
    limingDose: number | null;
  }>;
  fieldSummary: { P2O5: number; K2O: number; MgO: number; CaO: number } | null;
  limingRequirement: { need: string; displayName: string; doseCaOTonPerHa: number } | null;
  status: 'draft' | 'calculated' | 'approved' | 'archived';
  createdAt: any;
  updatedAt: any;
}

export interface FertilizationPlanRepository {
  save(accountId: AccountId, plan: FertilizationPlanData): Promise<void>;
  findById(accountId: AccountId, planId: PlanId): Promise<FertilizationPlanData | null>;
  findByFieldId(accountId: AccountId, fieldId: FieldId): Promise<FertilizationPlanData[]>;
  findByFarmId(accountId: AccountId, farmId: FarmId): Promise<FertilizationPlanData[]>;
  listByAccount(accountId: AccountId, filters?: { season?: string; fieldId?: string; farmId?: string }): Promise<FertilizationPlanData[]>;
  delete(accountId: AccountId, planId: PlanId): Promise<void>;
}
