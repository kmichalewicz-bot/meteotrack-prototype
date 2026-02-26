import type { DomainEvent, Timestamp } from '@meteotrack/shared-kernel';

export interface PhoneVerifiedPayload {
  readonly userId: string;
  readonly phoneNumber: string;
}

export class PhoneVerified implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'iam.user.phone_verified';
  readonly aggregateId: string;
  readonly aggregateType = 'User';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: PhoneVerifiedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: PhoneVerifiedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(
    userId: string,
    phoneNumber: string,
    now: Timestamp,
  ): PhoneVerified {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new PhoneVerified(
      eventId,
      userId,
      new Date(now.seconds * 1000).toISOString(),
      { userId, phoneNumber },
    );
  }
}
