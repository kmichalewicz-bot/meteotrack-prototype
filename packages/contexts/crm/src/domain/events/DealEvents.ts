import type { DomainEvent, Timestamp } from '@meteotrack/shared-kernel';

// --- DealCreated ---

export interface DealCreatedPayload {
  readonly dealId: string;
  readonly title: string;
  readonly companyId: string;
  readonly pipelineId: string;
  readonly stageId: string;
  readonly ownerId: string;
  readonly season: string;
  readonly valueAmount: number;
  readonly valueCurrency: string;
}

export class DealCreated implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.deal.created';
  readonly aggregateId: string;
  readonly aggregateType = 'Deal';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: DealCreatedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: DealCreatedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: DealCreatedPayload, now: Timestamp): DealCreated {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new DealCreated(
      eventId,
      payload.dealId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- DealUpdated ---

export interface DealUpdatedPayload {
  readonly dealId: string;
  readonly updatedFields: ReadonlyArray<string>;
  readonly updatedBy: string;
}

export class DealUpdated implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.deal.updated';
  readonly aggregateId: string;
  readonly aggregateType = 'Deal';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: DealUpdatedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: DealUpdatedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: DealUpdatedPayload, now: Timestamp): DealUpdated {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new DealUpdated(
      eventId,
      payload.dealId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- DealStageMoved ---

export interface DealStageMovedPayload {
  readonly dealId: string;
  readonly pipelineId: string;
  readonly fromStageId: string;
  readonly toStageId: string;
  readonly movedBy: string;
}

export class DealStageMoved implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.deal.stage_moved';
  readonly aggregateId: string;
  readonly aggregateType = 'Deal';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: DealStageMovedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: DealStageMovedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: DealStageMovedPayload, now: Timestamp): DealStageMoved {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new DealStageMoved(
      eventId,
      payload.dealId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- DealWon ---

export interface DealWonPayload {
  readonly dealId: string;
  readonly companyId: string;
  readonly finalValueAmount: number;
  readonly finalValueCurrency: string;
  readonly season: string;
  readonly wonBy: string;
}

export class DealWon implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.deal.won';
  readonly aggregateId: string;
  readonly aggregateType = 'Deal';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: DealWonPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: DealWonPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: DealWonPayload, now: Timestamp): DealWon {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new DealWon(
      eventId,
      payload.dealId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- DealLost ---

export interface DealLostPayload {
  readonly dealId: string;
  readonly companyId: string;
  readonly lostReason: string;
  readonly competitorName: string | null;
  readonly lostBy: string;
}

export class DealLost implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.deal.lost';
  readonly aggregateId: string;
  readonly aggregateType = 'Deal';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: DealLostPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: DealLostPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: DealLostPayload, now: Timestamp): DealLost {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new DealLost(
      eventId,
      payload.dealId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}

// --- DealSeasonalHold ---

export interface DealSeasonalHoldPayload {
  readonly dealId: string;
  readonly season: string;
  readonly resumeDate: string;
  readonly holdBy: string;
}

export class DealSeasonalHold implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.deal.seasonal_hold';
  readonly aggregateId: string;
  readonly aggregateType = 'Deal';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: DealSeasonalHoldPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: DealSeasonalHoldPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: DealSeasonalHoldPayload, now: Timestamp): DealSeasonalHold {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new DealSeasonalHold(
      eventId,
      payload.dealId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}
