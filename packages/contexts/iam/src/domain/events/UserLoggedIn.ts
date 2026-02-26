import type { DomainEvent, Timestamp } from '@meteotrack/shared-kernel';

export interface UserLoggedInPayload {
  readonly userId: string;
  readonly email: string;
  readonly ipAddress: string;
  readonly userAgent: string;
}

export class UserLoggedIn implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'iam.user.logged_in';
  readonly aggregateId: string;
  readonly aggregateType = 'User';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: UserLoggedInPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: UserLoggedInPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(
    userId: string,
    email: string,
    ipAddress: string,
    userAgent: string,
    now: Timestamp,
  ): UserLoggedIn {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new UserLoggedIn(
      eventId,
      userId,
      new Date(now.seconds * 1000).toISOString(),
      { userId, email, ipAddress, userAgent },
    );
  }
}
