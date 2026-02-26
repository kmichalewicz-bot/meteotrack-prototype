import type { Firestore } from 'firebase-admin/firestore';
import type {
  PlanId,
  FarmId,
  AccountId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import {
  createPlanId,
  createFarmId,
  createAccountId,
} from '@meteotrack/shared-kernel';
import { SeasonPlan } from '../../domain/entities/SeasonPlan';
import type { SeasonPlanProps, SeasonPlanStatus } from '../../domain/entities/SeasonPlan';
import type { SeasonPlanRepository } from '../../domain/ports/driven/SeasonPlanRepository';
import { seasonPlansCol, seasonPlanDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore <-> Domain mapping
// ---------------------------------------------------------------------------

interface SeasonPlanDocument {
  accountId: string;
  farmId: string;
  season: string;
  status: string;
  submittedBy: string | null;
  submittedAt: { seconds: number; nanoseconds: number } | null;
  reviewedBy: string | null;
  reviewedAt: { seconds: number; nanoseconds: number } | null;
  reviewComment: string | null;
  activatedAt: { seconds: number; nanoseconds: number } | null;
  completedAt: { seconds: number; nanoseconds: number } | null;
  revertReason: string | null;
  revertedAt: { seconds: number; nanoseconds: number } | null;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
}

function toDocument(plan: SeasonPlan): SeasonPlanDocument {
  return {
    accountId: plan.accountId as string,
    farmId: plan.farmId as string,
    season: plan.season,
    status: plan.status,
    submittedBy: plan.submittedBy,
    submittedAt: plan.submittedAt as { seconds: number; nanoseconds: number } | null,
    reviewedBy: plan.reviewedBy,
    reviewedAt: plan.reviewedAt as { seconds: number; nanoseconds: number } | null,
    reviewComment: plan.reviewComment,
    activatedAt: plan.activatedAt as { seconds: number; nanoseconds: number } | null,
    completedAt: plan.completedAt as { seconds: number; nanoseconds: number } | null,
    revertReason: plan.revertReason,
    revertedAt: plan.revertedAt as { seconds: number; nanoseconds: number } | null,
    createdAt: plan.createdAt as { seconds: number; nanoseconds: number },
    updatedAt: plan.updatedAt as { seconds: number; nanoseconds: number },
  };
}

function toDomain(id: string, data: SeasonPlanDocument): SeasonPlan {
  const props: SeasonPlanProps = {
    accountId: createAccountId(data.accountId),
    farmId: createFarmId(data.farmId),
    season: data.season,
    status: data.status as SeasonPlanStatus,
    submittedBy: data.submittedBy,
    submittedAt: data.submittedAt as Timestamp | null,
    reviewedBy: data.reviewedBy,
    reviewedAt: data.reviewedAt as Timestamp | null,
    reviewComment: data.reviewComment,
    activatedAt: data.activatedAt as Timestamp | null,
    completedAt: data.completedAt as Timestamp | null,
    revertReason: data.revertReason ?? null,
    revertedAt: (data.revertedAt ?? null) as Timestamp | null,
    createdAt: data.createdAt as Timestamp,
    updatedAt: data.updatedAt as Timestamp,
  };
  return SeasonPlan.reconstitute(createPlanId(id), props);
}

// ---------------------------------------------------------------------------
// Repository implementation
// ---------------------------------------------------------------------------

export class FirestoreSeasonPlanRepository implements SeasonPlanRepository {
  constructor(
    private readonly db: Firestore,
    private readonly accountId: AccountId,
  ) {}

  async findById(id: PlanId): Promise<SeasonPlan | null> {
    // Season plans are nested under farms, so we need to search across
    // all farms for this account using a collection group query.
    const snap = await this.db
      .collectionGroup('season_plans')
      .where('accountId', '==', this.accountId as string)
      .get();

    const doc = snap.docs.find((d) => d.id === (id as string));
    if (!doc) return null;
    return toDomain(doc.id, doc.data() as SeasonPlanDocument);
  }

  async findByFarmAndSeason(farmId: FarmId, season: string): Promise<SeasonPlan | null> {
    const snap = await seasonPlansCol(this.db, this.accountId, farmId)
      .where('season', '==', season)
      .limit(1)
      .get();

    if (snap.empty) return null;
    const doc = snap.docs[0];
    return toDomain(doc.id, doc.data() as SeasonPlanDocument);
  }

  async listPendingReview(accountId: AccountId): Promise<SeasonPlan[]> {
    const snap = await this.db
      .collectionGroup('season_plans')
      .where('accountId', '==', accountId as string)
      .where('status', '==', 'review')
      .get();

    return snap.docs.map((d) => toDomain(d.id, d.data() as SeasonPlanDocument));
  }

  async save(plan: SeasonPlan): Promise<void> {
    const ref = seasonPlanDoc(this.db, this.accountId, plan.farmId, plan.id);
    await ref.set(toDocument(plan), { merge: true });
  }
}
