import type { DomainEvent, Timestamp } from '@meteotrack/shared-kernel';

// --- QuoteCreated ---

export interface QuoteCreatedPayload {
  readonly quoteId: string;
  readonly quoteNumber: string;
  readonly dealId: string;
  readonly companyId: string;
  readonly totalAmount: number;
  readonly totalCurrency: string;
  readonly createdBy: string;
}

export class QuoteCreated implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.quote.created';
  readonly aggregateId: string;
  readonly aggregateType = 'Quote';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: QuoteCreatedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: QuoteCreatedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: QuoteCreatedPayload, now: Timestamp): QuoteCreated {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new QuoteCreated(
      eventId,
      payload.quoteId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- QuoteUpdated ---

export interface QuoteUpdatedPayload {
  readonly quoteId: string;
  readonly updatedFields: ReadonlyArray<string>;
  readonly updatedBy: string;
}

export class QuoteUpdated implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.quote.updated';
  readonly aggregateId: string;
  readonly aggregateType = 'Quote';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: QuoteUpdatedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: QuoteUpdatedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: QuoteUpdatedPayload, now: Timestamp): QuoteUpdated {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new QuoteUpdated(
      eventId,
      payload.quoteId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- QuoteSent ---

export interface QuoteSentPayload {
  readonly quoteId: string;
  readonly recipientEmail: string;
  readonly sentBy: string;
  readonly viewToken: string;
}

export class QuoteSent implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.quote.sent';
  readonly aggregateId: string;
  readonly aggregateType = 'Quote';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: QuoteSentPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: QuoteSentPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: QuoteSentPayload, now: Timestamp): QuoteSent {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new QuoteSent(
      eventId,
      payload.quoteId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- QuoteViewed ---

export interface QuoteViewedPayload {
  readonly quoteId: string;
  readonly viewedByIp: string;
  readonly viewToken: string;
}

export class QuoteViewed implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.quote.viewed';
  readonly aggregateId: string;
  readonly aggregateType = 'Quote';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: QuoteViewedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: QuoteViewedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: QuoteViewedPayload, now: Timestamp): QuoteViewed {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new QuoteViewed(
      eventId,
      payload.quoteId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- QuoteAccepted ---

export interface QuoteAcceptedPayload {
  readonly quoteId: string;
  readonly dealId: string;
  readonly acceptedByContactId: string;
}

export class QuoteAccepted implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.quote.accepted';
  readonly aggregateId: string;
  readonly aggregateType = 'Quote';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: QuoteAcceptedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: QuoteAcceptedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: QuoteAcceptedPayload, now: Timestamp): QuoteAccepted {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new QuoteAccepted(
      eventId,
      payload.quoteId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- QuoteRejected ---

export interface QuoteRejectedPayload {
  readonly quoteId: string;
  readonly dealId: string;
  readonly rejectedByContactId: string;
  readonly reason: string | null;
}

export class QuoteRejected implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.quote.rejected';
  readonly aggregateId: string;
  readonly aggregateType = 'Quote';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: QuoteRejectedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: QuoteRejectedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: QuoteRejectedPayload, now: Timestamp): QuoteRejected {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new QuoteRejected(
      eventId,
      payload.quoteId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}
