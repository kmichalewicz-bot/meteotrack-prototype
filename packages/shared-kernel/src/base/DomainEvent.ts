export interface DomainEvent {
  readonly eventId: string;
  readonly eventType: string;
  readonly aggregateId: string;
  readonly aggregateType: string;
  readonly occurredOn: string;
  readonly version: number;
  /** Domain events carry additional context-specific payload fields. */
  readonly [key: string]: unknown;
}

export interface DomainEventEnvelope<T = unknown> {
  readonly eventId: string;
  readonly eventType: string;
  readonly aggregateId: string;
  readonly aggregateType: string;
  readonly context: string;
  readonly occurredOn: string;
  readonly correlationId: string;
  readonly causationId?: string;
  readonly payload: T;
  readonly version: number;
}
