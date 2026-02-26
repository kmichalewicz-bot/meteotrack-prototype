import type { DomainEvent, Timestamp } from '@meteotrack/shared-kernel';

// --- ActivityCreated ---

export type ActivityType = 'call' | 'email' | 'meeting' | 'note' | 'task' | 'visit';

export interface ActivityCreatedPayload {
  readonly activityId: string;
  readonly activityType: ActivityType;
  readonly subject: string;
  readonly contactId: string | null;
  readonly companyId: string | null;
  readonly dealId: string | null;
  readonly ownerId: string;
  readonly dueDate: string | null;
}

export class ActivityCreated implements DomainEvent {
  readonly eventId: string;
  readonly eventType = 'crm.activity.created';
  readonly aggregateId: string;
  readonly aggregateType = 'Activity';
  readonly occurredOn: string;
  readonly version = 1;
  readonly payload: ActivityCreatedPayload;
  readonly [key: string]: unknown;

  private constructor(
    eventId: string,
    aggregateId: string,
    occurredOn: string,
    payload: ActivityCreatedPayload,
  ) {
    this.eventId = eventId;
    this.aggregateId = aggregateId;
    this.occurredOn = occurredOn;
    this.payload = payload;
  }

  static create(payload: ActivityCreatedPayload, now: Timestamp): ActivityCreated {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new ActivityCreated(
      eventId,
      payload.activityId,
      new Date(now.seconds * 1000).toISOString(),
      payload,
    );
  }
}
