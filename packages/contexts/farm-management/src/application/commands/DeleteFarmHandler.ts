import type { FarmId } from '@meteotrack/shared-kernel';
import type { FarmRepository } from '../../domain/ports/driven/FarmRepository';
import type { FieldRepository } from '../../domain/ports/driven/FieldRepository';
import { FarmNotFoundError } from '../../domain/errors';
import { HttpsError } from 'firebase-functions/v2/https';

export interface DeleteFarmCommand {
  readonly farmId: FarmId;
}

export class DeleteFarmHandler {
  constructor(
    private readonly farmRepository: FarmRepository,
    private readonly fieldRepository: FieldRepository,
  ) {}

  async execute(command: DeleteFarmCommand): Promise<void> {
    const farm = await this.farmRepository.findById(command.farmId);
    if (!farm) {
      throw new FarmNotFoundError(command.farmId as string);
    }

    // Check if farm has any active (non-archived) fields
    const fields = await this.fieldRepository.findByFarmId(command.farmId);
    const activeFields = fields.filter(f => f.status === 'active');

    if (activeFields.length > 0) {
      throw new HttpsError(
        'failed-precondition',
        `Cannot delete farm with ${activeFields.length} active field(s). Please archive or reassign all fields first.`,
        {
          code: 'FARM_HAS_ACTIVE_FIELDS',
          farmId: command.farmId as string,
          activeFieldCount: activeFields.length,
          activeFieldIds: activeFields.map(f => f.id as string),
        }
      );
    }

    // Archive (soft-delete) the farm
    farm.archive();
    await this.farmRepository.save(farm);

    // Cascade deletion of related data (archived fields, treatments, etc.)
    // will be handled by onFarmDeleted Cloud Function trigger
  }
}
