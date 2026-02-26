import type { DomainEvent, Timestamp } from '@meteotrack/shared-kernel';

// --- CompanyCreated ---

export interface CompanyCreatedPayload {
  readonly companyId: string;
  readonly name: string;
  readonly nip: string | null;
  readonly ownerId: string;
}

export class CompanyCreated implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.company.created';
  readonly aggregateId: string;
  readonly aggregateType = 'Company';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: CompanyCreatedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: CompanyCreatedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: CompanyCreatedPayload, now: Timestamp): CompanyCreated {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new CompanyCreated(
      eventId,
      payload.companyId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- CompanyUpdated ---

export interface CompanyUpdatedPayload {
  readonly companyId: string;
  readonly updatedFields: ReadonlyArray<string>;
  readonly updatedBy: string;
}

export class CompanyUpdated implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.company.updated';
  readonly aggregateId: string;
  readonly aggregateType = 'Company';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: CompanyUpdatedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: CompanyUpdatedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: CompanyUpdatedPayload, now: Timestamp): CompanyUpdated {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new CompanyUpdated(
      eventId,
      payload.companyId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- CompanyArchived ---

export interface CompanyArchivedPayload {
  readonly companyId: string;
  readonly archivedBy: string;
  readonly reason: string | null;
}

export class CompanyArchived implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.company.archived';
  readonly aggregateId: string;
  readonly aggregateType = 'Company';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: CompanyArchivedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: CompanyArchivedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: CompanyArchivedPayload, now: Timestamp): CompanyArchived {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new CompanyArchived(
      eventId,
      payload.companyId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}
