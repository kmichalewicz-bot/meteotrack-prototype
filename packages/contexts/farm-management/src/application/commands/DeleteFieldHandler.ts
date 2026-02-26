import type { FieldId } from '@meteotrack/shared-kernel';
import type { FarmManagementDomainEvent } from '../../domain/events';
import type { FieldRepository } from '../../domain/ports/driven/FieldRepository';
import type { FarmRepository } from '../../domain/ports/driven/FarmRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import { FieldNotFoundError } from '../../domain/errors';

export interface DeleteFieldCommand {
  fieldId: FieldId;
}

export class DeleteFieldHandler {
  constructor(
    private readonly fieldRepo: FieldRepository,
    private readonly farmRepo: FarmRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(cmd: DeleteFieldCommand): Promise<void> {
    const field = await this.fieldRepo.findById(cmd.fieldId);
    if (!field) {
      throw new FieldNotFoundError(cmd.fieldId as string);
    }

    const areaToRemove = field.areaHectares;
    const farmId = field.farmId;

    // Soft-delete (archive)
    field.delete();
    await this.fieldRepo.save(field);

    // Update farm counters
    const farm = await this.farmRepo.findById(farmId);
    if (farm) {
      farm.decrementFieldCount(areaToRemove);
      await this.farmRepo.save(farm);
    }

    // Publish events
    const events = field.clearDomainEvents();
    await this.eventPublisher.publishMany(
      events as unknown as FarmManagementDomainEvent[],
    );
  }
}
