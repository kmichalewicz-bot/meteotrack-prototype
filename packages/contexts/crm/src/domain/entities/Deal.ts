import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  DealId,
  CompanyId,
  ContactId,
  PipelineId,
  PipelineStageId,
  CrmProductId,
  UserId,
  Timestamp,
} from '@meteotrack/shared-kernel';

import type { PipelineStageType } from './Pipeline';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type DealStatus = 'open' | 'won' | 'lost' | 'seasonal_hold';

export interface DealLineItemProps {
  readonly id: string;
  readonly productId: CrmProductId;
  readonly productName: string;
  readonly farmName: string | null;
  readonly farmHectares: number | null;
  readonly quantity: number;
  readonly quantityUnit: string;
  readonly unitPrice: number;
  readonly unitCost: number | null;
  readonly discountPercent: number;
  readonly totalNet: number;
  readonly totalCost: number | null;
  readonly marginNet: number | null;
  readonly sortOrder: number;
}

export interface DealProps {
  readonly name: string;
  readonly companyId: CompanyId;
  readonly contactId: ContactId;
  readonly pipelineId: PipelineId;
  readonly stageId: PipelineStageId;
  readonly value: number;
  readonly currency: 'PLN';
  readonly season: string;
  readonly expectedCloseDate: Timestamp | null;
  readonly stageEnteredAt: Timestamp;
  readonly lineItems: DealLineItemProps[];
  readonly ownerId: UserId;
  readonly lostReason: string | null;
  readonly notes: string | null;
  readonly tags: string[];
  readonly status: DealStatus;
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
    aggregateType: 'Deal',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

function computeValue(lineItems: DealLineItemProps[]): number {
  return lineItems.reduce((sum, li) => sum + li.totalNet, 0);
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class Deal extends AggregateRoot<DealId> {
  private props: DealProps;

  private constructor(id: DealId, props: DealProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate ---------------------------------------------

  static create(params: {
    id: DealId;
    name: string;
    companyId: CompanyId;
    contactId: ContactId;
    pipelineId: PipelineId;
    stageId: PipelineStageId;
    season: string;
    expectedCloseDate?: Timestamp | null;
    lineItems?: DealLineItemProps[];
    ownerId: UserId;
    notes?: string | null;
    tags?: string[];
  }): Deal {
    const now = createTimestamp();
    const items = params.lineItems ?? [];

    const props: DealProps = {
      name: params.name,
      companyId: params.companyId,
      contactId: params.contactId,
      pipelineId: params.pipelineId,
      stageId: params.stageId,
      value: computeValue(items),
      currency: 'PLN',
      season: params.season,
      expectedCloseDate: params.expectedCloseDate ?? null,
      stageEnteredAt: now,
      lineItems: items,
      ownerId: params.ownerId,
      lostReason: null,
      notes: params.notes ?? null,
      tags: params.tags ?? [],
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };

    const deal = new Deal(params.id, props);

    deal.addDomainEvent({
      ...makeEventBase('crm.deal.created', params.id as string),
      dealId: params.id,
      name: params.name,
      companyId: params.companyId,
      contactId: params.contactId,
      pipelineId: params.pipelineId,
      stageId: params.stageId,
      value: props.value,
      ownerId: params.ownerId,
    });

    return deal;
  }

  // -- Factory: reconstitute from persistence -----------------------------

  static reconstitute(id: DealId, props: DealProps): Deal {
    return new Deal(id, props);
  }

  // -- Getters ------------------------------------------------------------

  get name(): string { return this.props.name; }
  get companyId(): CompanyId { return this.props.companyId; }
  get contactId(): ContactId { return this.props.contactId; }
  get pipelineId(): PipelineId { return this.props.pipelineId; }
  get stageId(): PipelineStageId { return this.props.stageId; }
  get value(): number { return this.props.value; }
  get currency(): 'PLN' { return this.props.currency; }
  get season(): string { return this.props.season; }
  get expectedCloseDate(): Timestamp | null { return this.props.expectedCloseDate; }
  get stageEnteredAt(): Timestamp { return this.props.stageEnteredAt; }
  get lineItems(): DealLineItemProps[] { return this.props.lineItems; }
  get ownerId(): UserId { return this.props.ownerId; }
  get lostReason(): string | null { return this.props.lostReason; }
  get notes(): string | null { return this.props.notes; }
  get tags(): string[] { return this.props.tags; }
  get status(): DealStatus { return this.props.status; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }

  // -- Commands -----------------------------------------------------------

  updateDetails(params: {
    name?: string;
    season?: string;
    expectedCloseDate?: Timestamp | null;
    notes?: string | null;
    tags?: string[];
  }): void {
    this.props = {
      ...this.props,
      name: params.name ?? this.props.name,
      season: params.season ?? this.props.season,
      expectedCloseDate: params.expectedCloseDate !== undefined
        ? params.expectedCloseDate
        : this.props.expectedCloseDate,
      notes: params.notes !== undefined ? params.notes : this.props.notes,
      tags: params.tags ?? this.props.tags,
      updatedAt: createTimestamp(),
    };
  }

  moveStage(newStageId: PipelineStageId, stageType: PipelineStageType): void {
    const now = createTimestamp();
    const previousStageId = this.props.stageId;

    this.props = {
      ...this.props,
      stageId: newStageId,
      stageEnteredAt: now,
      updatedAt: now,
    };

    this.addDomainEvent({
      ...makeEventBase('crm.deal.stage_moved', this.id as string),
      dealId: this.id,
      previousStageId,
      newStageId,
      stageType,
    });

    if (stageType === 'won') {
      this.markWon();
    } else if (stageType === 'lost') {
      this.markLost(null);
    }
  }

  addLineItem(item: DealLineItemProps): void {
    const newItems = [...this.props.lineItems, item];
    this.props = {
      ...this.props,
      lineItems: newItems,
      value: computeValue(newItems),
      updatedAt: createTimestamp(),
    };
  }

  removeLineItem(itemId: string): void {
    const newItems = this.props.lineItems.filter((li) => li.id !== itemId);
    this.props = {
      ...this.props,
      lineItems: newItems,
      value: computeValue(newItems),
      updatedAt: createTimestamp(),
    };
  }

  updateLineItem(itemId: string, updates: Partial<DealLineItemProps>): void {
    const newItems = this.props.lineItems.map((li) =>
      li.id === itemId ? { ...li, ...updates } : li,
    );
    this.props = {
      ...this.props,
      lineItems: newItems,
      value: computeValue(newItems),
      updatedAt: createTimestamp(),
    };
  }

  markWon(): void {
    this.props = {
      ...this.props,
      status: 'won',
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.deal.won', this.id as string),
      dealId: this.id,
      value: this.props.value,
      companyId: this.props.companyId,
      contactId: this.props.contactId,
    });
  }

  markLost(reason: string | null): void {
    this.props = {
      ...this.props,
      status: 'lost',
      lostReason: reason,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.deal.lost', this.id as string),
      dealId: this.id,
      lostReason: reason,
    });
  }

  markSeasonalHold(): void {
    this.props = {
      ...this.props,
      status: 'seasonal_hold',
      updatedAt: createTimestamp(),
    };
  }
}
