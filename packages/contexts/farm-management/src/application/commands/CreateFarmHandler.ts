import { createFarmId } from '@meteotrack/shared-kernel';
import type { FarmId, AccountId } from '@meteotrack/shared-kernel';
import { Farm } from '../../domain/entities/Farm';
import type { FarmManagementDomainEvent } from '../../domain/events';
import type { FarmRepository } from '../../domain/ports/driven/FarmRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import { InvalidProducerCodeError } from '../../domain/errors';

export interface CreateFarmCommand {
  accountId: AccountId;
  name: string;
  producerCode?: string | null;
}

export interface CreateFarmResult {
  farmId: FarmId;
}

export class CreateFarmHandler {
  constructor(
    private readonly farmRepo: FarmRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(cmd: CreateFarmCommand): Promise<CreateFarmResult> {
    // Validate producer code if provided
    if (cmd.producerCode) {
      if (!/^\d{9}$/.test(cmd.producerCode)) {
        throw new InvalidProducerCodeError(cmd.producerCode);
      }
    }

    const farmId = createFarmId(crypto.randomUUID());

    const farm = Farm.create({
      id: farmId,
      accountId: cmd.accountId,
      name: cmd.name,
      producerCode: cmd.producerCode,
    });

    await this.farmRepo.save(farm);

    // Publish events
    const events = farm.clearDomainEvents();
    await this.eventPublisher.publishMany(
      events as unknown as FarmManagementDomainEvent[],
    );

    return { farmId };
  }
}
