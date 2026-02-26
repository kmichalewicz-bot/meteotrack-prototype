import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import {
  createFarmId,
  createTreatmentId,
  createTreatmentTypeId,
  createFieldId,
  createInventoryItemId,
} from '@meteotrack/shared-kernel';
import type { TreatmentCategory, TreatmentProps } from '../../domain/entities/Treatment';
import type { MeasureUnit } from '../../domain/entities/InventoryItem';

import { CreateTreatmentHandler } from '../../application/commands/CreateTreatmentHandler';
import { AddProductToTreatmentHandler } from '../../application/commands/AddProductToTreatmentHandler';
import { StartTreatmentHandler } from '../../application/commands/StartTreatmentHandler';
import { CompleteTreatmentHandler } from '../../application/commands/CompleteTreatmentHandler';
import { CancelTreatmentHandler } from '../../application/commands/CancelTreatmentHandler';
import { CreateTreatmentTypeHandler } from '../../application/commands/CreateTreatmentTypeHandler';
import { GetTreatmentDashboardHandler } from '../../application/queries/GetTreatmentDashboardHandler';
import { ListTreatmentTypesHandler } from '../../application/queries/ListTreatmentTypesHandler';
import { GetTreatmentsByFieldHandler } from '../../application/queries/GetTreatmentsByFieldHandler';

import { FirestoreTreatmentRepository } from '../persistence/FirestoreTreatmentRepository';
import { FirestoreTreatmentTypeRepository } from '../persistence/FirestoreTreatmentTypeRepository';
import { FirestoreInventoryRepository } from '../persistence/FirestoreInventoryRepository';
import { FirestoreEventPublisher } from '../messaging/FirestoreEventPublisher';
import { requireAuth, resolveAccountId, getDb, mapDomainError, requireFarmPermission } from './helpers';

// ---------------------------------------------------------------------------
// createTreatment
// ---------------------------------------------------------------------------

export const createTreatment = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const uid = requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        season_year: number;
        treatment_type_id: string;
        field_ids: string[];
        field_names: string[];
        treated_area_ha: number;
        crop_name?: string | null;
        crop_variety?: string | null;
        bbch_stage?: string | null;
        planned_date?: string | null;
        buffer_zone_ha?: number | null;
        notes?: string | null;
        source_type?: TreatmentProps['sourceType'];
        recommendation_id?: string | null;
      };

      requireFarmPermission(request, data.farm_id, 'farm.treatment.create');

      const farmId = createFarmId(data.farm_id);
      const treatmentRepo = new FirestoreTreatmentRepository(db, accountId, farmId);
      const typeRepo = new FirestoreTreatmentTypeRepository(db, accountId, farmId);
      const eventPublisher = new FirestoreEventPublisher(db);

      const handler = new CreateTreatmentHandler(treatmentRepo, typeRepo, eventPublisher);
      const result = await handler.execute({
        farmId,
        accountId,
        seasonYear: data.season_year,
        treatmentTypeId: createTreatmentTypeId(data.treatment_type_id),
        fieldIds: data.field_ids.map(createFieldId),
        fieldNames: data.field_names,
        treatedAreaHa: data.treated_area_ha,
        createdBy: uid,
        cropName: data.crop_name,
        cropVariety: data.crop_variety,
        bbchStage: data.bbch_stage,
        plannedDate: data.planned_date,
        bufferZoneHa: data.buffer_zone_ha,
        notes: data.notes,
        sourceType: data.source_type,
        recommendationId: data.recommendation_id,
      });

      return { treatmentId: result.treatmentId as string };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// addTreatmentProduct
// ---------------------------------------------------------------------------

export const addTreatmentProduct = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        treatment_id: string;
        inventory_item_id: string;
        dosage_per_ha: number;
        dosage_unit: MeasureUnit;
        registration_number?: string | null;
      };

      requireFarmPermission(request, data.farm_id, 'farm.treatment.update');

      const farmId = createFarmId(data.farm_id);
      const treatmentRepo = new FirestoreTreatmentRepository(db, accountId, farmId);
      const inventoryRepo = new FirestoreInventoryRepository(db, accountId, farmId);
      const eventPublisher = new FirestoreEventPublisher(db);

      const handler = new AddProductToTreatmentHandler(
        treatmentRepo,
        inventoryRepo,
        eventPublisher,
      );
      const result = await handler.execute({
        treatmentId: createTreatmentId(data.treatment_id),
        inventoryItemId: createInventoryItemId(data.inventory_item_id),
        dosagePerHa: data.dosage_per_ha,
        dosageUnit: data.dosage_unit,
        registrationNumber: data.registration_number,
      });

      return result;
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// startTreatment
// ---------------------------------------------------------------------------

export const startTreatment = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as { farm_id: string; treatment_id: string };

      requireFarmPermission(request, data.farm_id, 'farm.treatment.update');

      const farmId = createFarmId(data.farm_id);
      const treatmentRepo = new FirestoreTreatmentRepository(db, accountId, farmId);
      const eventPublisher = new FirestoreEventPublisher(db);

      const handler = new StartTreatmentHandler(treatmentRepo, eventPublisher);
      await handler.execute({
        treatmentId: createTreatmentId(data.treatment_id),
      });

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// completeTreatment
// ---------------------------------------------------------------------------

export const completeTreatment = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as { farm_id: string; treatment_id: string };

      requireFarmPermission(request, data.farm_id, 'farm.treatment.complete');

      const farmId = createFarmId(data.farm_id);
      const treatmentRepo = new FirestoreTreatmentRepository(db, accountId, farmId);
      const eventPublisher = new FirestoreEventPublisher(db);

      const handler = new CompleteTreatmentHandler(treatmentRepo, eventPublisher);
      await handler.execute({
        treatmentId: createTreatmentId(data.treatment_id),
      });

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// cancelTreatment
// ---------------------------------------------------------------------------

export const cancelTreatment = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        treatment_id: string;
        reason?: string | null;
      };

      requireFarmPermission(request, data.farm_id, 'farm.treatment.cancel');

      const farmId = createFarmId(data.farm_id);
      const treatmentRepo = new FirestoreTreatmentRepository(db, accountId, farmId);
      const eventPublisher = new FirestoreEventPublisher(db);

      const handler = new CancelTreatmentHandler(treatmentRepo, eventPublisher);
      await handler.execute({
        treatmentId: createTreatmentId(data.treatment_id),
        reason: data.reason,
      });

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// getTreatmentDashboard
// ---------------------------------------------------------------------------

export const getTreatmentDashboard = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as { farm_id: string; season_year: number };

      requireFarmPermission(request, data.farm_id, 'farm.treatment.read');

      const farmId = createFarmId(data.farm_id);
      const treatmentRepo = new FirestoreTreatmentRepository(db, accountId, farmId);

      const handler = new GetTreatmentDashboardHandler(treatmentRepo);
      return await handler.execute({
        farmId,
        seasonYear: data.season_year,
      });
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// listTreatmentTypes
// ---------------------------------------------------------------------------

export const listTreatmentTypes = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as { farm_id: string };

      requireFarmPermission(request, data.farm_id, 'farm.treatment.read');

      const farmId = createFarmId(data.farm_id);
      const typeRepo = new FirestoreTreatmentTypeRepository(db, accountId, farmId);

      const handler = new ListTreatmentTypesHandler(typeRepo);
      const types = await handler.execute({ farmId });

      return { types };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// createTreatmentType
// ---------------------------------------------------------------------------

export const createTreatmentType = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        name: string;
        category: TreatmentCategory;
        icon: string;
        color: string;
        requires_product: boolean;
        requires_dosage: boolean;
        requires_sor_compliance?: boolean;
        sort_order?: number;
      };

      requireFarmPermission(request, data.farm_id, 'farm.treatment.create');

      const farmId = createFarmId(data.farm_id);
      const typeRepo = new FirestoreTreatmentTypeRepository(db, accountId, farmId);

      const handler = new CreateTreatmentTypeHandler(typeRepo);
      const result = await handler.execute({
        farmId,
        name: data.name,
        category: data.category,
        icon: data.icon,
        color: data.color,
        requiresProduct: data.requires_product,
        requiresDosage: data.requires_dosage,
        requiresSorCompliance: data.requires_sor_compliance,
        sortOrder: data.sort_order,
      });

      return { treatmentTypeId: result.treatmentTypeId as string };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// getTreatmentsByField
// ---------------------------------------------------------------------------

export const getTreatmentsByField = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as { farm_id: string; field_id: string };

      requireFarmPermission(request, data.farm_id, 'farm.treatment.read');

      const farmId = createFarmId(data.farm_id);
      const treatmentRepo = new FirestoreTreatmentRepository(db, accountId, farmId);

      const handler = new GetTreatmentsByFieldHandler(treatmentRepo);
      const treatments = await handler.execute({
        fieldId: createFieldId(data.field_id),
      });

      return { treatments };
    } catch (err) {
      mapDomainError(err);
    }
  },
);
