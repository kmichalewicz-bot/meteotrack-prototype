import type { FarmId } from '@meteotrack/shared-kernel';
import type { FarmRepository } from '../../domain/ports/driven/FarmRepository';
import { FarmNotFoundError, InvalidProducerCodeError } from '../../domain/errors';

export interface UpdateFarmCommand {
  readonly farmId: FarmId;
  readonly name?: string;
  readonly producerCode?: string | null;
}

export class UpdateFarmHandler {
  constructor(private readonly farmRepository: FarmRepository) {}

  async execute(command: UpdateFarmCommand): Promise<void> {
    const farm = await this.farmRepository.findById(command.farmId);
    if (!farm) {
      throw new FarmNotFoundError(command.farmId as string);
    }

    if (command.name !== undefined) {
      const trimmed = command.name.trim();
      if (!trimmed) {
        throw new Error('Nazwa gospodarstwa nie moze byc pusta');
      }
      farm.updateName(trimmed);
    }

    if (command.producerCode !== undefined) {
      if (command.producerCode === null || command.producerCode === '') {
        farm.updateProducerCode('');
      } else {
        if (!/^\d{9}$/.test(command.producerCode)) {
          throw new InvalidProducerCodeError(command.producerCode);
        }
        farm.updateProducerCode(command.producerCode);
      }
    }

    await this.farmRepository.save(farm);
  }
}
