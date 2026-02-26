import type { Repository } from '@meteotrack/shared-kernel';
import type { FarmId, RefuelingId } from '@meteotrack/shared-kernel';
import type { Refueling } from '../../entities/Refueling';

export interface RefuelingRepository extends Repository<Refueling, RefuelingId> {
  findByFarmId(
    farmId: FarmId,
    options?: { limit?: number; tankId?: string },
  ): Promise<Refueling[]>;
}
