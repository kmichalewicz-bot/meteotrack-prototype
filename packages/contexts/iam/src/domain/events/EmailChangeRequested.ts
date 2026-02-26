import type { DomainEvent, Timestamp } from '@meteotrack/shared-kernel';

export interface EmailChangeRequestedPayload {
  readonly userId: string;
  readonly currentEmail: string;
  readonly newEmail: string;
}

export class EmailChangeRequested implements DomainEvent {
  readonly [key: string]: unknown;
  readonly eventId: string;
  readonly eventType = 'iam.user.email_change_requested';
  readonly aggregateId: string;
  readonly aggregateType = 'User';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: EmailChangeRequestedPayload;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: EmailChangeRequestedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(
    userId: string,
    currentEmail: string,
    newEmail: string,
    now: Timestamp,
  ): EmailChangeRequested {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new EmailChangeRequested(
      eventId,
      userId,
      new Date(now.seconds * 1000).toISOString(),
      { userId, currentEmail, newEmail },
    );
  }
}
