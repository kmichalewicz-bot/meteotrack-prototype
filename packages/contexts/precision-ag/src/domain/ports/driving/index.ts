import type { AgronomicSoilCategory, LabMethod } from '../../reference-data/types';

export interface CreatePlanCommand {
  accountId: string;
  farmId: string;
  fieldId: string;
  season: string;
  crop: string;
  plannedYield: number;
  labMethod: LabMethod;
  soilCategory: AgronomicSoilCategory;
}

export interface AddSamplesCommand {
  accountId: string;
  planId: string;
  samples: Array<{
    id: string;
    P: number;
    K: number;
    Mg: number;
    pH: number;
    soilCategory: AgronomicSoilCategory;
  }>;
}

export interface CalculatePlanCommand {
  accountId: string;
  planId: string;
}

export interface ApprovePlanCommand {
  accountId: string;
  planId: string;
}

export interface UpdateAssumptionsCommand {
  accountId: string;
  planId: string;
  plannedYield?: number;
  yieldCorrections?: { P: number; K: number; Mg: number };
  mineralFertilizers?: Array<{
    name: string; dose: number; N: number; P2O5: number; K2O: number; MgO: number;
  }>;
  organicFertilizers?: Array<{
    type: string; dose: number; N: number; P2O5: number; K2O: number; MgO: number;
    utilization: { N: number; P2O5: number; K2O: number; MgO: number };
  }>;
}

export interface GetPlanQuery {
  accountId: string;
  planId: string;
}

export interface ListPlansQuery {
  accountId: string;
  farmId?: string;
  fieldId?: string;
  season?: string;
}
