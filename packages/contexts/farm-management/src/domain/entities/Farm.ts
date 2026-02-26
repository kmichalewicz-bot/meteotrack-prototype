import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  FarmId,
  AccountId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import type { BillingProfileProps } from '../value-objects/BillingProfile';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type FarmStatus = 'active' | 'archived';

export interface FarmProps {
  readonly accountId: AccountId;
  readonly name: string;
  readonly producerCode: string | null;
  readonly billingProfile: BillingProfileProps | null;
  readonly totalAreaHectares: number;
  readonly fieldCount: number;
  readonly status: FarmStatus;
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
    aggregateType: 'Farm',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class Farm extends AggregateRoot<FarmId> {
  private props: FarmProps;

  private constructor(id: FarmId, props: FarmProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate -------------------------------------------

  static create(params: {
    id: FarmId;
    accountId: AccountId;
    name: string;
    producerCode?: string | null;
  }): Farm {
    const now = createTimestamp();

    const props: FarmProps = {
      accountId: params.accountId,
      name: params.name,
      producerCode: params.producerCode ?? null,
      billingProfile: null,
      totalAreaHectares: 0,
      fieldCount: 0,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };

    const farm = new Farm(params.id, props);

    farm.addDomainEvent({
      ...makeEventBase('farm-management.farm.created', params.id as string),
      farmId: params.id,
      accountId: params.accountId,
      name: params.name,
      producerCode: params.producerCode ?? null,
    });

    return farm;
  }

  // -- Factory: reconstitute from persistence ---------------------------

  static reconstitute(id: FarmId, props: FarmProps): Farm {
    return new Farm(id, props);
  }

  // -- Getters ----------------------------------------------------------

  get accountId(): AccountId { return this.props.accountId; }
  get name(): string { return this.props.name; }
  get producerCode(): string | null { return this.props.producerCode; }
  get billingProfile(): BillingProfileProps | null { return this.props.billingProfile; }
  get totalAreaHectares(): number { return this.props.totalAreaHectares; }
  get fieldCount(): number { return this.props.fieldCount; }
  get status(): FarmStatus { return this.props.status; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }

  // -- Commands ---------------------------------------------------------

  updateName(name: string): void {
    this.props = {
      ...this.props,
      name,
      updatedAt: createTimestamp(),
    };
  }

  updateProducerCode(code: string): void {
    this.props = {
      ...this.props,
      producerCode: code,
      updatedAt: createTimestamp(),
    };
  }

  updateBillingProfile(profile: BillingProfileProps): void {
    this.props = {
      ...this.props,
      billingProfile: profile,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('farm-management.farm.billing_profile_updated', this.id as string),
      farmId: this.id,
      billingType: profile.type,
    });
  }

  archive(): void {
    this.props = {
      ...this.props,
      status: 'archived',
      updatedAt: createTimestamp(),
    };
  }

  incrementFieldCount(areaHa: number): void {
    this.props = {
      ...this.props,
      fieldCount: this.props.fieldCount + 1,
      totalAreaHectares: this.props.totalAreaHectares + areaHa,
      updatedAt: createTimestamp(),
    };
  }

  decrementFieldCount(areaHa: number): void {
    this.props = {
      ...this.props,
      fieldCount: Math.max(0, this.props.fieldCount - 1),
      totalAreaHectares: Math.max(0, this.props.totalAreaHectares - areaHa),
      updatedAt: createTimestamp(),
    };
  }
}
