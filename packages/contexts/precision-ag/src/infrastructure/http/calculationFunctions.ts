import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { AddSamplesToPlanHandler } from '../../application/commands/AddSamplesToPlanHandler';
import { CalculatePlanHandler } from '../../application/commands/CalculatePlanHandler';
import { FirestorePlanRepository } from '../persistence/FirestorePlanRepository';
import { requireFarmPermission, resolveAccountId, getDb, mapDomainError } from './helpers';

export const addSamplesToPlan = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const data = request.data as {
        planId: string;
        farmId: string;
        samples: Array<{ id: string; P: number; K: number; Mg: number; pH: number; soilCategory: string }>;
      };
      requireFarmPermission(request, data.farmId, 'farm.precision_ag.create');
      const accountId = resolveAccountId(request);
      const repo = new FirestorePlanRepository(getDb());
      const handler = new AddSamplesToPlanHandler(repo);
      await handler.execute({ accountId: accountId as string, planId: data.planId, samples: data.samples as any });
      return { success: true };
    } catch (err) { mapDomainError(err); }
  },
);

export const calculateFertilizationPlan = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const data = request.data as { planId: string; farmId: string };
      requireFarmPermission(request, data.farmId, 'farm.precision_ag.create');
      const accountId = resolveAccountId(request);
      const repo = new FirestorePlanRepository(getDb());
      const handler = new CalculatePlanHandler(repo);
      const plan = await handler.execute({ accountId: accountId as string, planId: data.planId });
      return { plan };
    } catch (err) { mapDomainError(err); }
  },
);
