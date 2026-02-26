import type { Repository } from '@meteotrack/shared-kernel';
import type { FarmId, StockMovementId } from '@meteotrack/shared-kernel';
import type { StockMovement } from '../../entities/StockMovement';

export interface StockMovementRepository extends Repository<StockMovement, StockMovementId> {
  findByFarmId(
    farmId: FarmId,
    options?: { limit?: number; direction?: 'IN' | 'OUT'; category?: string },
  ): Promise<StockMovement[]>;
}
