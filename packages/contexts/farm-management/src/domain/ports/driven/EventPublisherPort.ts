import type { FarmManagementDomainEvent } from '../../events';

export interface EventPublisherPort {
  publish(event: FarmManagementDomainEvent): Promise<void>;
  publishMany(events: ReadonlyArray<FarmManagementDomainEvent>): Promise<void>;
}
