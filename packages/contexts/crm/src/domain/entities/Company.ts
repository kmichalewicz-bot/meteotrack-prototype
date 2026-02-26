import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  CompanyId,
  UserId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type CompanyStatus = 'active' | 'archived';
export type LegalEntityType =
  | 'sole_proprietor'
  | 'sp_z_oo'
  | 'spolka_cywilna'
  | 'spoldzielnia'
  | 'other';

export interface AddressProps {
  readonly street: string | null;
  readonly city: string;
  readonly postalCode: string | null;
  readonly voivodeship: string | null;
  readonly powiat: string | null;
  readonly gmina: string | null;
}

export interface CompanyProps {
  readonly name: string;
  readonly nip: string | null;
  readonly legalEntityType: LegalEntityType;
  readonly address: AddressProps;
  readonly totalHectares: number | null;
  readonly mainCrops: string[];
  readonly farmCount: number;
  readonly website: string | null;
  readonly notes: string | null;
  readonly tags: string[];
  readonly ownerId: UserId;
  readonly meteotrackAccountId: string | null;
  readonly fieldCount: number | null;
  readonly totalFieldHectares: number | null;
  readonly soilHealthScore: number | null;
  readonly lastNdviDate: Timestamp | null;
  readonly activeAlerts: string[];
  readonly status: CompanyStatus;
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
    aggregateType: 'Company',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class Company extends AggregateRoot<CompanyId> {
  private props: CompanyProps;

  private constructor(id: CompanyId, props: CompanyProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate ---------------------------------------------

  static create(params: {
    id: CompanyId;
    name: string;
    nip?: string | null;
    legalEntityType: LegalEntityType;
    address: AddressProps;
    totalHectares?: number | null;
    mainCrops?: string[];
    farmCount?: number;
    website?: string | null;
    notes?: string | null;
    tags?: string[];
    ownerId: UserId;
    meteotrackAccountId?: string | null;
  }): Company {
    const now = createTimestamp();

    const props: CompanyProps = {
      name: params.name,
      nip: params.nip ?? null,
      legalEntityType: params.legalEntityType,
      address: params.address,
      totalHectares: params.totalHectares ?? null,
      mainCrops: params.mainCrops ?? [],
      farmCount: params.farmCount ?? 0,
      website: params.website ?? null,
      notes: params.notes ?? null,
      tags: params.tags ?? [],
      ownerId: params.ownerId,
      meteotrackAccountId: params.meteotrackAccountId ?? null,
      fieldCount: null,
      totalFieldHectares: null,
      soilHealthScore: null,
      lastNdviDate: null,
      activeAlerts: [],
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };

    const company = new Company(params.id, props);

    company.addDomainEvent({
      ...makeEventBase('crm.company.created', params.id as string),
      companyId: params.id,
      name: params.name,
      ownerId: params.ownerId,
    });

    return company;
  }

  // -- Factory: reconstitute from persistence -----------------------------

  static reconstitute(id: CompanyId, props: CompanyProps): Company {
    return new Company(id, props);
  }

  // -- Getters ------------------------------------------------------------

  get name(): string { return this.props.name; }
  get nip(): string | null { return this.props.nip; }
  get legalEntityType(): LegalEntityType { return this.props.legalEntityType; }
  get address(): AddressProps { return this.props.address; }
  get totalHectares(): number | null { return this.props.totalHectares; }
  get mainCrops(): string[] { return this.props.mainCrops; }
  get farmCount(): number { return this.props.farmCount; }
  get website(): string | null { return this.props.website; }
  get notes(): string | null { return this.props.notes; }
  get tags(): string[] { return this.props.tags; }
  get ownerId(): UserId { return this.props.ownerId; }
  get meteotrackAccountId(): string | null { return this.props.meteotrackAccountId; }
  get fieldCount(): number | null { return this.props.fieldCount; }
  get totalFieldHectares(): number | null { return this.props.totalFieldHectares; }
  get soilHealthScore(): number | null { return this.props.soilHealthScore; }
  get lastNdviDate(): Timestamp | null { return this.props.lastNdviDate; }
  get activeAlerts(): string[] { return this.props.activeAlerts; }
  get status(): CompanyStatus { return this.props.status; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }

  // -- Commands -----------------------------------------------------------

  updateDetails(params: {
    name?: string;
    nip?: string | null;
    legalEntityType?: LegalEntityType;
    address?: AddressProps;
    totalHectares?: number | null;
    mainCrops?: string[];
    farmCount?: number;
    website?: string | null;
    notes?: string | null;
    meteotrackAccountId?: string | null;
  }): void {
    this.props = {
      ...this.props,
      name: params.name ?? this.props.name,
      nip: params.nip !== undefined ? params.nip : this.props.nip,
      legalEntityType: params.legalEntityType ?? this.props.legalEntityType,
      address: params.address ?? this.props.address,
      totalHectares: params.totalHectares !== undefined ? params.totalHectares : this.props.totalHectares,
      mainCrops: params.mainCrops ?? this.props.mainCrops,
      farmCount: params.farmCount ?? this.props.farmCount,
      website: params.website !== undefined ? params.website : this.props.website,
      notes: params.notes !== undefined ? params.notes : this.props.notes,
      meteotrackAccountId: params.meteotrackAccountId !== undefined
        ? params.meteotrackAccountId
        : this.props.meteotrackAccountId,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.company.updated', this.id as string),
      companyId: this.id,
    });
  }

  archive(): void {
    this.props = {
      ...this.props,
      status: 'archived',
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.company.archived', this.id as string),
      companyId: this.id,
    });
  }

  addTag(tag: string): void {
    if (this.props.tags.includes(tag)) return;
    this.props = {
      ...this.props,
      tags: [...this.props.tags, tag],
      updatedAt: createTimestamp(),
    };
  }

  removeTag(tag: string): void {
    this.props = {
      ...this.props,
      tags: this.props.tags.filter((t) => t !== tag),
      updatedAt: createTimestamp(),
    };
  }
}
