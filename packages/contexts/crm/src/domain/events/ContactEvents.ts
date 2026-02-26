import type { DomainEvent, Timestamp } from '@meteotrack/shared-kernel';

// --- ContactCreated ---

export interface ContactCreatedPayload {
  readonly contactId: string;
  readonly companyId: string | null;
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string | null;
  readonly phone: string | null;
  readonly role: string;
  readonly ownerId: string;
}

export class ContactCreated implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.contact.created';
  readonly aggregateId: string;
  readonly aggregateType = 'Contact';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: ContactCreatedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: ContactCreatedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: ContactCreatedPayload, now: Timestamp): ContactCreated {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new ContactCreated(
      eventId,
      payload.contactId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- ContactUpdated ---

export interface ContactUpdatedPayload {
  readonly contactId: string;
  readonly updatedFields: ReadonlyArray<string>;
  readonly updatedBy: string;
}

export class ContactUpdated implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.contact.updated';
  readonly aggregateId: string;
  readonly aggregateType = 'Contact';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: ContactUpdatedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: ContactUpdatedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: ContactUpdatedPayload, now: Timestamp): ContactUpdated {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new ContactUpdated(
      eventId,
      payload.contactId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- ContactArchived ---

export interface ContactArchivedPayload {
  readonly contactId: string;
  readonly archivedBy: string;
  readonly reason: string | null;
}

export class ContactArchived implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.contact.archived';
  readonly aggregateId: string;
  readonly aggregateType = 'Contact';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: ContactArchivedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: ContactArchivedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: ContactArchivedPayload, now: Timestamp): ContactArchived {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new ContactArchived(
      eventId,
      payload.contactId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}
