import type { FieldId, AccountId } from '@meteotrack/shared-kernel';
import type { SoilCategory } from '../../domain/entities/Field';
import type { FarmManagementDomainEvent } from '../../domain/events';
import type { FieldRepository } from '../../domain/ports/driven/FieldRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import { FieldNotFoundError } from '../../domain/errors';

export interface UpdateFieldDetailsCommand {
  fieldId: FieldId;
  accountId: AccountId;
  name?: string | null;
  displayColor?: string | null;
  soilCategory?: SoilCategory | null;
}

export class UpdateFieldDetailsHandler {
  constructor(
    private readonly fieldRepo: FieldRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(cmd: UpdateFieldDetailsCommand): Promise<void> {
    const field = await this.fieldRepo.findById(cmd.fieldId);
    if (!field) {
      throw new FieldNotFoundError(cmd.fieldId as string);
    }

    // Update properties if provided (ignore null and undefined)
    if (cmd.name != null) {
      field.updateName(cmd.name);
    }

    if (cmd.displayColor != null) {
      field.updateDisplayColor(cmd.displayColor);
    }

    if (cmd.soilCategory !== undefined) {
      field.updateSoilCategory(cmd.soilCategory);
    }

    // Persist
    await this.fieldRepo.save(field);

    // Publish events
    const events = field.clearDomainEvents();
    await this.eventPublisher.publishMany(
      events as unknown as FarmManagementDomainEvent[],
    );
  }
}
