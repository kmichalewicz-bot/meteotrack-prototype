import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { createFarmId, createPlanId, createCropRotationEntryId } from '@meteotrack/shared-kernel';

import { FirestoreSeasonPlanRepository } from '../persistence/FirestoreSeasonPlanRepository';
import { FirestoreCropRotationRepository } from '../persistence/FirestoreCropRotationRepository';
import { FirestoreEventPublisher } from '../messaging/FirestoreEventPublisher';
import { requireAuth, resolveAccountId, getDb, mapDomainError, requireFarmPermission } from './helpers';
import { SeasonPlan } from '../../domain/entities/SeasonPlan';
import { SeasonPlanNotFoundError, SeasonPlanNotEditableError } from '../../domain/errors';
import type { FarmManagementDomainEvent } from '../../domain/events';

// ---------------------------------------------------------------------------
// getSeasonPlan
// ---------------------------------------------------------------------------

export const getSeasonPlan = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farmId: string;
        season: string;
      };

      requireFarmPermission(request, data.farmId, 'farm.season_plan.read');

      const repo = new FirestoreSeasonPlanRepository(db, accountId);
      const plan = await repo.findByFarmAndSeason(
        createFarmId(data.farmId),
        data.season,
      );

      if (!plan) {
        throw new SeasonPlanNotFoundError(`${data.farmId}/${data.season}`);
      }

      return {
        plan: {
          id: plan.id as string,
          accountId: plan.accountId as string,
          farmId: plan.farmId as string,
          season: plan.season,
          status: plan.status,
          submittedBy: plan.submittedBy,
          submittedAt: plan.submittedAt,
          reviewedBy: plan.reviewedBy,
          reviewedAt: plan.reviewedAt,
          reviewComment: plan.reviewComment,
          activatedAt: plan.activatedAt,
          completedAt: plan.completedAt,
          createdAt: plan.createdAt,
          updatedAt: plan.updatedAt,
        },
      };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// submitSeasonPlanForReview
// ---------------------------------------------------------------------------

export const submitSeasonPlanForReview = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const uid = requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farmId: string;
        season: string;
      };

      requireFarmPermission(request, data.farmId, 'farm.season_plan.update');

      const repo = new FirestoreSeasonPlanRepository(db, accountId);
      const eventPublisher = new FirestoreEventPublisher(db);
      const farmId = createFarmId(data.farmId);

      let plan = await repo.findByFarmAndSeason(farmId, data.season);

      if (!plan) {
        // Auto-create draft plan if it does not exist yet
        plan = SeasonPlan.create({
          id: createPlanId(crypto.randomUUID()),
          accountId,
          farmId,
          season: data.season,
        });
      }

      plan.submitForReview(uid);

      await repo.save(plan);

      // Publish domain events
      const events = plan.clearDomainEvents() as unknown as FarmManagementDomainEvent[];
      for (const event of events) {
        await eventPublisher.publish(event);
      }

      return { planId: plan.id as string, status: plan.status };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// approveSeasonPlan
// ---------------------------------------------------------------------------

export const approveSeasonPlan = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const uid = requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farmId: string;
        season: string;
        comment?: string;
      };

      requireFarmPermission(request, data.farmId, 'farm.season_plan.update');

      const repo = new FirestoreSeasonPlanRepository(db, accountId);
      const eventPublisher = new FirestoreEventPublisher(db);
      const farmId = createFarmId(data.farmId);

      const plan = await repo.findByFarmAndSeason(farmId, data.season);
      if (!plan) {
        throw new SeasonPlanNotFoundError(`${data.farmId}/${data.season}`);
      }

      plan.approve(uid, data.comment);

      await repo.save(plan);

      const approveEvents = plan.clearDomainEvents() as unknown as FarmManagementDomainEvent[];
      for (const event of approveEvents) {
        await eventPublisher.publish(event);
      }

      return { planId: plan.id as string, status: plan.status };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// rejectSeasonPlan
// ---------------------------------------------------------------------------

export const rejectSeasonPlan = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const uid = requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farmId: string;
        season: string;
        comment: string;
      };

      requireFarmPermission(request, data.farmId, 'farm.season_plan.update');

      const repo = new FirestoreSeasonPlanRepository(db, accountId);
      const eventPublisher = new FirestoreEventPublisher(db);
      const farmId = createFarmId(data.farmId);

      const plan = await repo.findByFarmAndSeason(farmId, data.season);
      if (!plan) {
        throw new SeasonPlanNotFoundError(`${data.farmId}/${data.season}`);
      }

      plan.reject(uid, data.comment);

      await repo.save(plan);

      const rejectEvents = plan.clearDomainEvents() as unknown as FarmManagementDomainEvent[];
      for (const event of rejectEvents) {
        await eventPublisher.publish(event);
      }

      return { planId: plan.id as string, status: plan.status };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// activateSeasonPlan
// ---------------------------------------------------------------------------

export const activateSeasonPlan = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farmId: string;
        season: string;
      };

      requireFarmPermission(request, data.farmId, 'farm.season_plan.update');

      const repo = new FirestoreSeasonPlanRepository(db, accountId);
      const farmId = createFarmId(data.farmId);

      const plan = await repo.findByFarmAndSeason(farmId, data.season);
      if (!plan) {
        throw new SeasonPlanNotFoundError(`${data.farmId}/${data.season}`);
      }

      plan.activate();

      await repo.save(plan);

      return { planId: plan.id as string, status: plan.status };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// completeSeasonPlan
// ---------------------------------------------------------------------------

export const completeSeasonPlan = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farmId: string;
        season: string;
      };

      requireFarmPermission(request, data.farmId, 'farm.season_plan.update');

      const repo = new FirestoreSeasonPlanRepository(db, accountId);
      const farmId = createFarmId(data.farmId);

      const plan = await repo.findByFarmAndSeason(farmId, data.season);
      if (!plan) {
        throw new SeasonPlanNotFoundError(`${data.farmId}/${data.season}`);
      }

      plan.complete();

      await repo.save(plan);

      return { planId: plan.id as string, status: plan.status };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// revertSeasonPlanToDraft
// ---------------------------------------------------------------------------

export const revertSeasonPlanToDraft = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const uid = requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farmId: string;
        season: string;
        reason: string;
      };

      requireFarmPermission(request, data.farmId, 'farm.season_plan.update');

      const repo = new FirestoreSeasonPlanRepository(db, accountId);
      const eventPublisher = new FirestoreEventPublisher(db);
      const farmId = createFarmId(data.farmId);

      const plan = await repo.findByFarmAndSeason(farmId, data.season);
      if (!plan) {
        throw new SeasonPlanNotFoundError(`${data.farmId}/${data.season}`);
      }

      plan.revertToDraft(data.reason, uid);

      await repo.save(plan);

      const events = plan.clearDomainEvents() as unknown as FarmManagementDomainEvent[];
      for (const event of events) {
        await eventPublisher.publish(event);
      }

      return { planId: plan.id as string, status: plan.status };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// removeFieldFromSeasonPlan
// ---------------------------------------------------------------------------

export const removeFieldFromSeasonPlan = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farmId: string;
        season: string;
        cropRotationEntryId: string;
      };

      requireFarmPermission(request, data.farmId, 'farm.season_plan.update');

      const planRepo = new FirestoreSeasonPlanRepository(db, accountId);
      const farmId = createFarmId(data.farmId);

      const plan = await planRepo.findByFarmAndSeason(farmId, data.season);
      if (!plan) {
        throw new SeasonPlanNotFoundError(`${data.farmId}/${data.season}`);
      }

      if (!plan.isEditable) {
        throw new SeasonPlanNotEditableError(
          `Plan must be in 'draft' status to remove fields. Current status: '${plan.status}'`,
        );
      }

      const cropRotationRepo = new FirestoreCropRotationRepository(db, accountId);
      await cropRotationRepo.delete(createCropRotationEntryId(data.cropRotationEntryId));

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// listPendingReviews
// ---------------------------------------------------------------------------

export const listPendingReviews = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const repo = new FirestoreSeasonPlanRepository(db, accountId);
      const plans = await repo.listPendingReview(accountId);

      return {
        plans: plans.map((plan) => ({
          id: plan.id as string,
          accountId: plan.accountId as string,
          farmId: plan.farmId as string,
          season: plan.season,
          status: plan.status,
          submittedBy: plan.submittedBy,
          submittedAt: plan.submittedAt,
          createdAt: plan.createdAt,
          updatedAt: plan.updatedAt,
        })),
      };
    } catch (err) {
      mapDomainError(err);
    }
  },
);
