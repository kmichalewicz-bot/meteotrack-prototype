import type { Repository } from '@meteotrack/shared-kernel';
import type { FarmId, InventoryItemId, ProductId } from '@meteotrack/shared-kernel';
import type { InventoryItem, ProductCategory } from '../../entities/InventoryItem';

export interface InventoryRepository extends Repository<InventoryItem, InventoryItemId> {
  findByFarmId(farmId: FarmId): Promise<InventoryItem[]>;
  findByFarmAndProduct(farmId: FarmId, productId: ProductId): Promise<InventoryItem | null>;
  findByFarmAndCategory(farmId: FarmId, category: ProductCategory): Promise<InventoryItem[]>;
}
