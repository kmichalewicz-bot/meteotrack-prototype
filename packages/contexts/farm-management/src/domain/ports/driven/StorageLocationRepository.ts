import type { Repository } from '@meteotrack/shared-kernel';
import type { FarmId, StorageLocationId } from '@meteotrack/shared-kernel';
import type { StorageLocation } from '../../entities/StorageLocation';

export interface StorageLocationRepository extends Repository<StorageLocation, StorageLocationId> {
  findByFarmId(farmId: FarmId): Promise<StorageLocation[]>;
  findTanksByFarmId(farmId: FarmId): Promise<StorageLocation[]>;
}
