import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { createFarmId } from '@meteotrack/shared-kernel';

import { CreateFarmHandler } from '../../application/commands/CreateFarmHandler';
import { UpdateFarmHandler } from '../../application/commands/UpdateFarmHandler';
import { DeleteFarmHandler } from '../../application/commands/DeleteFarmHandler';
import { AssignFieldToFarmHandler } from '../../application/commands/AssignFieldToFarmHandler';
import { RecordCropRotationHandler } from '../../application/commands/RecordCropRotationHandler';
import { ListFarmsHandler } from '../../application/queries/ListFarmsHandler';

import { FirestoreFieldRepository } from '../persistence/FirestoreFieldRepository';
import { FirestoreFarmRepository } from '../persistence/FirestoreFarmRepository';
import { FirestoreFieldFarmAssignmentRepository } from '../persistence/FirestoreFieldFarmAssignmentRepository';
import { FirestoreCropRotationRepository } from '../persistence/FirestoreCropRotationRepository';
import { FirestoreEventPublisher } from '../messaging/FirestoreEventPublisher';
import { requireAuth, resolveAccountId, getDb, mapDomainError, requireFarmPermission } from './helpers';
import { createFieldId } from '@meteotrack/shared-kernel';
import type { SeasonType } from '../../domain/entities/CropRotationEntry';

// ---------------------------------------------------------------------------
// createFarm
// ---------------------------------------------------------------------------

export const createFarm = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        name: string;
        producerCode?: string | null;
      };
      const farmRepo = new FirestoreFarmRepository(db, accountId);
      const eventPublisher = new FirestoreEventPublisher(db);

      const handler = new CreateFarmHandler(farmRepo, eventPublisher);
      const result = await handler.execute({
        accountId,
        name: data.name,
        producerCode: data.producerCode,
      });

      return { farmId: result.farmId as string };
    } catch (err) {
      console.error('[createFarm] Error:', err); // DEBUG
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// updateFarm
// ---------------------------------------------------------------------------

export const updateFarm = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        name?: string;
        producer_code?: string | null;
      };

      requireFarmPermission(request, data.farm_id, 'farm.settings.update');

      const farmRepo = new FirestoreFarmRepository(db, accountId);
      const handler = new UpdateFarmHandler(farmRepo);

      await handler.execute({
        farmId: createFarmId(data.farm_id),
        name: data.name,
        producerCode: data.producer_code,
      });

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// listFarms
// ---------------------------------------------------------------------------

export const listFarms = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const farmRepo = new FirestoreFarmRepository(db, accountId);
      const handler = new ListFarmsHandler(farmRepo);
      const farms = await handler.execute({ accountId });

      return { farms };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// deleteFarm
// ---------------------------------------------------------------------------

export const deleteFarm = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
      };

      requireFarmPermission(request, data.farm_id, 'farm.settings.update');

      const farmRepo = new FirestoreFarmRepository(db, accountId);
      const fieldRepo = new FirestoreFieldRepository(db, accountId);
      const handler = new DeleteFarmHandler(farmRepo, fieldRepo);

      await handler.execute({
        farmId: createFarmId(data.farm_id),
      });

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// assignFieldToFarm
// ---------------------------------------------------------------------------

export const assignFieldToFarm = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        fieldId: string;
        newFarmId: string;
        seasonYear: number;
        reason?: string;
      };

      requireFarmPermission(request, data.newFarmId, 'farm.field.update');

      const fieldRepo = new FirestoreFieldRepository(db, accountId);
      const farmRepo = new FirestoreFarmRepository(db, accountId);
      const assignmentRepo = new FirestoreFieldFarmAssignmentRepository(db, accountId);
      const eventPublisher = new FirestoreEventPublisher(db);

      const handler = new AssignFieldToFarmHandler(
        fieldRepo,
        farmRepo,
        assignmentRepo,
        eventPublisher,
      );

      await handler.execute({
        fieldId: createFieldId(data.fieldId),
        newFarmId: createFarmId(data.newFarmId),
        seasonYear: data.seasonYear,
        reason: data.reason,
      });

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// recordCropRotation
// ---------------------------------------------------------------------------

export const recordCropRotation = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        fieldId: string;
        seasonYear: number;
        seasonType: SeasonType;
        cropName: string;
        cropVariety?: string | null;
        capCompliant?: boolean;
        notes?: string | null;
      };

      const fieldRepo = new FirestoreFieldRepository(db, accountId);
      const cropRotationRepo = new FirestoreCropRotationRepository(db, accountId);
      const eventPublisher = new FirestoreEventPublisher(db);

      const handler = new RecordCropRotationHandler(
        fieldRepo,
        cropRotationRepo,
        eventPublisher,
      );

      const result = await handler.execute({
        fieldId: createFieldId(data.fieldId),
        seasonYear: data.seasonYear,
        seasonType: data.seasonType,
        cropName: data.cropName,
        cropVariety: data.cropVariety,
        capCompliant: data.capCompliant,
        notes: data.notes,
      });

      return { entryId: result.entryId as string };
    } catch (err) {
      mapDomainError(err);
    }
  },
);
