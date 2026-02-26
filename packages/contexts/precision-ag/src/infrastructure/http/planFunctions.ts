import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { CreatePlanHandler } from '../../application/commands/CreatePlanHandler';
import { UpdateAssumptionsHandler } from '../../application/commands/UpdateAssumptionsHandler';
import { ApprovePlanHandler } from '../../application/commands/ApprovePlanHandler';
import { GetPlanHandler } from '../../application/queries/GetPlanHandler';
import { ListPlansHandler } from '../../application/queries/ListPlansHandler';
import { FirestorePlanRepository } from '../persistence/FirestorePlanRepository';
import { requireFarmPermission, resolveAccountId, getDb, mapDomainError } from './helpers';

export const createFertilizationPlan = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const data = request.data as {
        fieldId: string; farmId: string; season: string;
        crop: string; plannedYield: number; labMethod: string; soilCategory: string;
      };
      requireFarmPermission(request, data.farmId, 'farm.precision_ag.create');
      const accountId = resolveAccountId(request);
      const db = getDb();
      const repo = new FirestorePlanRepository(db);
      const handler = new CreatePlanHandler(repo);
      const result = await handler.execute({
        accountId: accountId as string, farmId: data.farmId, fieldId: data.fieldId,
        season: data.season, crop: data.crop, plannedYield: data.plannedYield,
        labMethod: data.labMethod as any, soilCategory: data.soilCategory as any,
      });
      return { planId: result.planId };
    } catch (err) { mapDomainError(err); }
  },
);

export const getFertilizationPlan = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const data = request.data as { planId: string; farmId: string };
      requireFarmPermission(request, data.farmId, 'farm.precision_ag.read');
      const accountId = resolveAccountId(request);
      const repo = new FirestorePlanRepository(getDb());
      const handler = new GetPlanHandler(repo);
      const plan = await handler.execute({ accountId: accountId as string, planId: data.planId });
      return { plan };
    } catch (err) { mapDomainError(err); }
  },
);

export const listFertilizationPlans = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const data = request.data as { farmId: string; fieldId?: string; season?: string };
      requireFarmPermission(request, data.farmId, 'farm.precision_ag.read');
      const accountId = resolveAccountId(request);
      const repo = new FirestorePlanRepository(getDb());
      const handler = new ListPlansHandler(repo);
      const plans = await handler.execute({
        accountId: accountId as string, farmId: data.farmId, fieldId: data.fieldId, season: data.season,
      });
      return { plans };
    } catch (err) { mapDomainError(err); }
  },
);

export const updatePlanAssumptions = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const data = request.data as {
        planId: string; farmId: string; plannedYield?: number;
        yieldCorrections?: { P: number; K: number; Mg: number };
        mineralFertilizers?: any[]; organicFertilizers?: any[];
      };
      requireFarmPermission(request, data.farmId, 'farm.precision_ag.create');
      const accountId = resolveAccountId(request);
      const repo = new FirestorePlanRepository(getDb());
      const handler = new UpdateAssumptionsHandler(repo);
      const plan = await handler.execute({
        accountId: accountId as string, planId: data.planId,
        plannedYield: data.plannedYield, yieldCorrections: data.yieldCorrections,
        mineralFertilizers: data.mineralFertilizers, organicFertilizers: data.organicFertilizers,
      });
      return { plan };
    } catch (err) { mapDomainError(err); }
  },
);

export const approveFertilizationPlan = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const data = request.data as { planId: string; farmId: string };
      requireFarmPermission(request, data.farmId, 'farm.precision_ag.create');
      const accountId = resolveAccountId(request);
      const repo = new FirestorePlanRepository(getDb());
      const handler = new ApprovePlanHandler(repo);
      await handler.execute({ accountId: accountId as string, planId: data.planId });
      return { success: true };
    } catch (err) { mapDomainError(err); }
  },
);
