import type { DomainEvent, Timestamp } from '@meteotrack/shared-kernel';
import type { UserType } from '../entities/User';

export interface UserRegisteredPayload {
  readonly userId: string;
  readonly email: string;
  readonly userType: UserType;
}

export class UserRegistered implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'iam.user.registered';
  readonly aggregateId: string;
  readonly aggregateType = 'User';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: UserRegisteredPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: UserRegisteredPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(
    userId: string,
    email: string,
    userType: UserType,
    now: Timestamp,
  ): UserRegistered {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new UserRegistered(
      eventId,
      userId,
      new Date(now.seconds * 1000).toISOString(),
      { userId, email, userType },
    );
  }
}
