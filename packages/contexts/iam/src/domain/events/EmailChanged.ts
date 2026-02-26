import type { DomainEvent, Timestamp } from '@meteotrack/shared-kernel';

export interface EmailChangedPayload {
  readonly userId: string;
  readonly previousEmail: string;
  readonly newEmail: string;
}

export class EmailChanged implements DomainEvent {
  readonly [key: string]: unknown;
  readonly eventId: string;
  readonly eventType = 'iam.user.email_changed';
  readonly aggregateId: string;
  readonly aggregateType = 'User';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: EmailChangedPayload;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: EmailChangedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(
    userId: string,
    previousEmail: string,
    newEmail: string,
    now: Timestamp,
  ): EmailChanged {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new EmailChanged(
      eventId,
      userId,
      new Date(now.seconds * 1000).toISOString(),
      { userId, previousEmail, newEmail },
    );
  }
}
