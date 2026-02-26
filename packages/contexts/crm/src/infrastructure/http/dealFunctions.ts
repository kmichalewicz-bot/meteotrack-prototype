import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';
import {
  createDealId,
  createCompanyId,
  createContactId,
  createPipelineId,
  createPipelineStageId,
} from '@meteotrack/shared-kernel';
import { Deal } from '../../domain/entities/Deal';
import type { DealLineItemProps } from '../../domain/entities/Deal';
import { FirestoreDealRepository } from '../persistence/FirestoreDealRepository';
import { FirestorePipelineRepository } from '../persistence/FirestorePipelineRepository';
import { requireStaffPermission, getDb, mapCrmError } from './helpers';

// ---------------------------------------------------------------------------
// Serialization helper
// ---------------------------------------------------------------------------

function serializeDeal(d: Deal) {
  return {
    id: d.id as string,
    name: d.name,
    companyId: d.companyId as string,
    contactId: d.contactId as string,
    pipelineId: d.pipelineId as string,
    stageId: d.stageId as string,
    value: d.value,
    currency: d.currency,
    season: d.season,
    expectedCloseDate: d.expectedCloseDate,
    stageEnteredAt: d.stageEnteredAt,
    lineItems: d.lineItems,
    ownerId: d.ownerId as string,
    lostReason: d.lostReason,
    notes: d.notes,
    tags: d.tags,
    status: d.status,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  };
}

// ---------------------------------------------------------------------------
// crmCreateDeal
// ---------------------------------------------------------------------------

export const crmCreateDeal = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const { userId: staffId } = requireStaffPermission(request, 'crm.deal.write');
      const db = getDb();

      const data = request.data as {
        name: string;
        companyId: string;
        contactId: string;
        pipelineId: string;
        stageId: string;
        season: string;
        expectedCloseDate?: { seconds: number; nanoseconds: number } | null;
        lineItems?: DealLineItemProps[];
        notes?: string | null;
        tags?: string[];
      };

      const dealId = createDealId(crypto.randomUUID());

      const deal = Deal.create({
        id: dealId,
        name: data.name,
        companyId: createCompanyId(data.companyId),
        contactId: createContactId(data.contactId),
        pipelineId: createPipelineId(data.pipelineId),
        stageId: createPipelineStageId(data.stageId),
        season: data.season,
        expectedCloseDate: data.expectedCloseDate ?? null,
        lineItems: data.lineItems ?? [],
        ownerId: staffId,
        notes: data.notes ?? null,
        tags: data.tags ?? [],
      });

      const repo = new FirestoreDealRepository(db);
      await repo.save(deal);

      return { dealId: dealId as string };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmUpdateDeal
// ---------------------------------------------------------------------------

export const crmUpdateDeal = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.deal.write');
      const db = getDb();

      const data = request.data as {
        dealId: string;
        name?: string;
        season?: string;
        expectedCloseDate?: { seconds: number; nanoseconds: number } | null;
        notes?: string | null;
        tags?: string[];
        lineItems?: DealLineItemProps[];
      };

      const repo = new FirestoreDealRepository(db);
      const deal = await repo.findById(createDealId(data.dealId));
      if (!deal) {
        throw new HttpsError('not-found', 'Deal not found');
      }

      deal.updateDetails({
        name: data.name,
        season: data.season,
        expectedCloseDate: data.expectedCloseDate,
        notes: data.notes,
        tags: data.tags,
      });

      // Replace line items if provided
      if (data.lineItems) {
        // Remove existing and re-add
        for (const existing of deal.lineItems) {
          deal.removeLineItem(existing.id);
        }
        for (const item of data.lineItems) {
          deal.addLineItem(item);
        }
      }

      await repo.save(deal);

      return { success: true };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmMoveDealStage
// ---------------------------------------------------------------------------

export const crmMoveDealStage = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.deal.write');
      const db = getDb();

      const data = request.data as {
        dealId: string;
        newStageId: string;
      };

      const dealRepo = new FirestoreDealRepository(db);
      const deal = await dealRepo.findById(createDealId(data.dealId));
      if (!deal) {
        throw new HttpsError('not-found', 'Deal not found');
      }

      // Look up pipeline to get stage type
      const pipelineRepo = new FirestorePipelineRepository(db);
      const pipeline = await pipelineRepo.findById(deal.pipelineId);
      if (!pipeline) {
        throw new HttpsError('not-found', 'Pipeline not found');
      }

      const targetStage = pipeline.stages.find(
        (s) => s.id === data.newStageId,
      );
      if (!targetStage) {
        throw new HttpsError('invalid-argument', 'Stage not found in pipeline');
      }

      deal.moveStage(
        createPipelineStageId(data.newStageId),
        targetStage.type,
      );

      await dealRepo.save(deal);

      return { success: true, newStatus: deal.status };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmListDeals
// ---------------------------------------------------------------------------

export const crmListDeals = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const { userId: staffId } = requireStaffPermission(request, 'crm.deal.read');
      const db = getDb();

      const data = request.data as {
        ownerId?: string;
        companyId?: string;
        status?: string;
      };

      const repo = new FirestoreDealRepository(db);

      let deals: ReadonlyArray<Deal>;
      if (data.companyId) {
        deals = await repo.listByCompany(createCompanyId(data.companyId));
      } else if (data.ownerId) {
        deals = await repo.listByOwner(
          data.ownerId as unknown as ReturnType<typeof requireStaffPermission>['userId'],
        );
      } else {
        deals = await repo.listByOwner(staffId);
      }

      return {
        deals: deals.map(serializeDeal),
      };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmGetDeal
// ---------------------------------------------------------------------------

export const crmGetDeal = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.deal.read');
      const db = getDb();

      const data = request.data as { dealId: string };

      const repo = new FirestoreDealRepository(db);
      const deal = await repo.findById(createDealId(data.dealId));
      if (!deal) {
        throw new HttpsError('not-found', 'Deal not found');
      }

      return serializeDeal(deal);
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmListDealsByStage
// ---------------------------------------------------------------------------

export const crmListDealsByStage = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.deal.read');
      const db = getDb();

      const data = request.data as { pipelineId: string };

      const pipelineRepo = new FirestorePipelineRepository(db);
      const pipeline = await pipelineRepo.findById(
        createPipelineId(data.pipelineId),
      );
      if (!pipeline) {
        throw new HttpsError('not-found', 'Pipeline not found');
      }

      const dealRepo = new FirestoreDealRepository(db);

      const stages = await Promise.all(
        pipeline.stages.map(async (stage) => {
          const deals = await dealRepo.listByStage(
            pipeline.id,
            createPipelineStageId(stage.id),
          );
          return {
            stageId: stage.id,
            stageName: stage.name,
            color: stage.color,
            probability: stage.probability,
            rottingDays: stage.rottingDays,
            type: stage.type,
            deals: deals.map(serializeDeal),
            totalValue: deals.reduce((sum, d) => sum + d.value, 0),
          };
        }),
      );

      return { pipelineId: data.pipelineId, stages };
    } catch (err) {
      mapCrmError(err);
    }
  },
);
