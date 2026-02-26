import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { createFarmId } from '@meteotrack/shared-kernel';

import { UpdateFarmBillingProfileHandler } from '../../application/commands/UpdateFarmBillingProfileHandler';
import { FirestoreFarmRepository } from '../persistence/FirestoreFarmRepository';
import { FirestoreEventPublisher } from '../messaging/FirestoreEventPublisher';
import { requireAuth, resolveAccountId, getDb, mapDomainError, requireFarmPermission } from './helpers';

export const updateFarmBillingProfile = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        billing_type: 'company' | 'individual';
        nip?: string;
        company_name?: string;
        company_address?: string;
        first_name?: string;
        last_name?: string;
        address?: {
          street: string;
          postal_code: string;
          city: string;
        };
        producer_code?: string | null;
      };

      requireFarmPermission(request, data.farm_id, 'farm.settings.update');

      const farmRepo = new FirestoreFarmRepository(db, accountId);
      const eventPublisher = new FirestoreEventPublisher(db);

      const handler = new UpdateFarmBillingProfileHandler(farmRepo, eventPublisher);

      await handler.execute({
        farmId: createFarmId(data.farm_id),
        billingType: data.billing_type,
        nip: data.nip,
        companyName: data.company_name,
        companyAddress: data.company_address,
        firstName: data.first_name,
        lastName: data.last_name,
        address: data.address
          ? {
              street: data.address.street,
              postalCode: data.address.postal_code,
              city: data.address.city,
            }
          : undefined,
        producerCode: data.producer_code,
      });

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);
