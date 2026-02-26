import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { GetAvailableCropsHandler } from '../../application/queries/GetAvailableCropsHandler';
import { ORGANIC_FERTILIZERS } from '../../domain/reference-data/organic-fertilizers';
import { requireFarmPermission, mapDomainError } from './helpers';

export const getAvailableCrops = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const data = request.data as { farmId: string };
      requireFarmPermission(request, data.farmId, 'farm.precision_ag.read');
      const handler = new GetAvailableCropsHandler();
      return { crops: handler.execute() };
    } catch (err) { mapDomainError(err); }
  },
);

export const getReferenceData = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const data = request.data as { farmId: string };
      requireFarmPermission(request, data.farmId, 'farm.precision_ag.read');
      return { organicFertilizers: ORGANIC_FERTILIZERS };
    } catch (err) { mapDomainError(err); }
  },
);
