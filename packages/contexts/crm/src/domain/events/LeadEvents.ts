import type { DomainEvent, Timestamp } from '@meteotrack/shared-kernel';

// --- LeadCreated ---

export interface LeadCreatedPayload {
  readonly leadId: string;
  readonly phoneNumber: string;
  readonly firstName: string | null;
  readonly lastName: string | null;
  readonly source: string;
  readonly assignedTo: string | null;
}

export class LeadCreated implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.lead.created';
  readonly aggregateId: string;
  readonly aggregateType = 'Lead';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: LeadCreatedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: LeadCreatedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: LeadCreatedPayload, now: Timestamp): LeadCreated {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new LeadCreated(
      eventId,
      payload.leadId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- LeadUpdated ---

export interface LeadUpdatedPayload {
  readonly leadId: string;
  readonly updatedFields: ReadonlyArray<string>;
}

export class LeadUpdated implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.lead.updated';
  readonly aggregateId: string;
  readonly aggregateType = 'Lead';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: LeadUpdatedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: LeadUpdatedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: LeadUpdatedPayload, now: Timestamp): LeadUpdated {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new LeadUpdated(
      eventId,
      payload.leadId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- LeadQualified ---

export interface LeadQualifiedPayload {
  readonly leadId: string;
  readonly qualifiedBy: string;
}

export class LeadQualified implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.lead.qualified';
  readonly aggregateId: string;
  readonly aggregateType = 'Lead';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: LeadQualifiedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: LeadQualifiedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: LeadQualifiedPayload, now: Timestamp): LeadQualified {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new LeadQualified(
      eventId,
      payload.leadId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- LeadRejected ---

export interface LeadRejectedPayload {
  readonly leadId: string;
  readonly rejectedBy: string;
  readonly reason: string;
}

export class LeadRejected implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.lead.rejected';
  readonly aggregateId: string;
  readonly aggregateType = 'Lead';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: LeadRejectedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: LeadRejectedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: LeadRejectedPayload, now: Timestamp): LeadRejected {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new LeadRejected(
      eventId,
      payload.leadId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- LeadConverted ---

export interface LeadConvertedPayload {
  readonly leadId: string;
  readonly contactId: string;
  readonly companyId: string;
  readonly convertedBy: string;
}

export class LeadConverted implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.lead.converted';
  readonly aggregateId: string;
  readonly aggregateType = 'Lead';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: LeadConvertedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: LeadConvertedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: LeadConvertedPayload, now: Timestamp): LeadConverted {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new LeadConverted(
      eventId,
      payload.leadId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}
