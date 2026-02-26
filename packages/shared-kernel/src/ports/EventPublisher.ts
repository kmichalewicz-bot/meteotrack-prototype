import type { DomainEventEnvelope } from '../base/DomainEvent';

export interface EventPublisher {
  publish(event: DomainEventEnvelope): Promise<void>;
  publishMany(events: DomainEventEnvelope[]): Promise<void>;
}
