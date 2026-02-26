import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  PlanId,
  FarmId,
  AccountId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SeasonPlanStatus = 'draft' | 'review' | 'approved' | 'active' | 'completed';

export interface SeasonPlanProps {
  readonly accountId: AccountId;
  readonly farmId: FarmId;
  readonly season: string; // '2025/26'
  readonly status: SeasonPlanStatus;
  readonly submittedBy: string | null;
  readonly submittedAt: Timestamp | null;
  readonly reviewedBy: string | null;
  readonly reviewedAt: Timestamp | null;
  readonly reviewComment: string | null;
  readonly activatedAt: Timestamp | null;
  readonly completedAt: Timestamp | null;
  readonly revertReason: string | null;
  readonly revertedAt: Timestamp | null;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeEventBase(eventType: string, aggregateId: string) {
  const now = new Date();
  return {
    eventId: crypto.randomUUID(),
    eventType,
    aggregateId,
    aggregateType: 'SeasonPlan',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class SeasonPlan extends AggregateRoot<PlanId> {
  private props: SeasonPlanProps;

  private constructor(id: PlanId, props: SeasonPlanProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate -------------------------------------------

  static create(params: {
    id: PlanId;
    accountId: AccountId;
    farmId: FarmId;
    season: string;
  }): SeasonPlan {
    const now = createTimestamp();

    const props: SeasonPlanProps = {
      accountId: params.accountId,
      farmId: params.farmId,
      season: params.season,
      status: 'draft',
      submittedBy: null,
      submittedAt: null,
      reviewedBy: null,
      reviewedAt: null,
      reviewComment: null,
      activatedAt: null,
      completedAt: null,
      revertReason: null,
      revertedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    return new SeasonPlan(params.id, props);
  }

  // -- Factory: reconstitute from persistence ---------------------------

  static reconstitute(id: PlanId, props: SeasonPlanProps): SeasonPlan {
    return new SeasonPlan(id, props);
  }

  // -- Getters ----------------------------------------------------------

  get accountId(): AccountId { return this.props.accountId; }
  get farmId(): FarmId { return this.props.farmId; }
  get season(): string { return this.props.season; }
  get status(): SeasonPlanStatus { return this.props.status; }
  get submittedBy(): string | null { return this.props.submittedBy; }
  get submittedAt(): Timestamp | null { return this.props.submittedAt; }
  get reviewedBy(): string | null { return this.props.reviewedBy; }
  get reviewedAt(): Timestamp | null { return this.props.reviewedAt; }
  get reviewComment(): string | null { return this.props.reviewComment; }
  get activatedAt(): Timestamp | null { return this.props.activatedAt; }
  get completedAt(): Timestamp | null { return this.props.completedAt; }
  get revertReason(): string | null { return this.props.revertReason; }
  get revertedAt(): Timestamp | null { return this.props.revertedAt; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }

  // -- Status Guards ----------------------------------------------------

  get canSubmitForReview(): boolean { return this.props.status === 'draft'; }
  get canApprove(): boolean { return this.props.status === 'review'; }
  get canReject(): boolean { return this.props.status === 'review'; }
  get canActivate(): boolean { return this.props.status === 'approved'; }
  get canComplete(): boolean { return this.props.status === 'active'; }
  get canRevertToDraft(): boolean {
    return this.props.status === 'review'
      || this.props.status === 'approved'
      || this.props.status === 'active';
  }
  get isEditable(): boolean { return this.props.status === 'draft'; }

  // -- Commands ---------------------------------------------------------

  submitForReview(submittedBy: string): void {
    if (!this.canSubmitForReview) {
      throw new Error(
        `Cannot transition season plan from '${this.props.status}' to 'review'`,
      );
    }

    const now = createTimestamp();

    this.props = {
      ...this.props,
      status: 'review',
      submittedBy,
      submittedAt: now,
      updatedAt: now,
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.season-plan.submitted',
        this._id as string,
      ),
      planId: this._id,
      farmId: this.props.farmId,
      season: this.props.season,
      submittedBy,
    });
  }

  approve(reviewedBy: string, comment?: string): void {
    if (!this.canApprove) {
      throw new Error(
        `Cannot transition season plan from '${this.props.status}' to 'approved'`,
      );
    }

    const now = createTimestamp();

    this.props = {
      ...this.props,
      status: 'approved',
      reviewedBy,
      reviewedAt: now,
      reviewComment: comment ?? null,
      updatedAt: now,
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.season-plan.approved',
        this._id as string,
      ),
      planId: this._id,
      farmId: this.props.farmId,
      season: this.props.season,
      approvedBy: reviewedBy,
    });
  }

  reject(reviewedBy: string, comment: string): void {
    if (!this.canReject) {
      throw new Error(
        `Cannot transition season plan from '${this.props.status}' to 'draft'`,
      );
    }

    const now = createTimestamp();

    this.props = {
      ...this.props,
      status: 'draft',
      reviewedBy,
      reviewedAt: now,
      reviewComment: comment,
      updatedAt: now,
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.season-plan.rejected',
        this._id as string,
      ),
      planId: this._id,
      farmId: this.props.farmId,
      season: this.props.season,
      rejectedBy: reviewedBy,
      comment,
    });
  }

  activate(): void {
    if (!this.canActivate) {
      throw new Error(
        `Cannot transition season plan from '${this.props.status}' to 'active'`,
      );
    }

    const now = createTimestamp();

    this.props = {
      ...this.props,
      status: 'active',
      activatedAt: now,
      updatedAt: now,
    };
  }

  complete(): void {
    if (!this.canComplete) {
      throw new Error(
        `Cannot transition season plan from '${this.props.status}' to 'completed'`,
      );
    }

    const now = createTimestamp();

    this.props = {
      ...this.props,
      status: 'completed',
      completedAt: now,
      updatedAt: now,
    };
  }

  revertToDraft(reason: string, revertedBy: string): void {
    if (!this.canRevertToDraft) {
      throw new Error(
        `Cannot revert season plan from '${this.props.status}' to 'draft'`,
      );
    }

    const previousStatus = this.props.status;
    const now = createTimestamp();

    this.props = {
      ...this.props,
      status: 'draft',
      revertReason: reason,
      revertedAt: now,
      updatedAt: now,
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.season-plan.reverted',
        this._id as string,
      ),
      planId: this._id,
      farmId: this.props.farmId,
      season: this.props.season,
      previousStatus,
      reason,
      revertedBy,
    });
  }
}
