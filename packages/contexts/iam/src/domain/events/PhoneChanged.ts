import type { DomainEvent, Timestamp } from '@meteotrack/shared-kernel';

export interface PhoneChangedPayload {
  readonly userId: string;
  readonly previousPhone: string | null;
  readonly newPhone: string;
}

export class PhoneChanged implements DomainEvent {
  readonly [key: string]: unknown;
  readonly eventId: string;
  readonly eventType = 'iam.user.phone_changed';
  readonly aggregateId: string;
  readonly aggregateType = 'User';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: PhoneChangedPayload;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: PhoneChangedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(
    userId: string,
    previousPhone: string | null,
    newPhone: string,
    now: Timestamp,
  ): PhoneChanged {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new PhoneChanged(
      eventId,
      userId,
      new Date(now.seconds * 1000).toISOString(),
      { userId, previousPhone, newPhone },
    );
  }
}
