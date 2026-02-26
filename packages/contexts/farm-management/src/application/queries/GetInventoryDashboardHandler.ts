import type { FarmId } from '@meteotrack/shared-kernel';
import type { InventoryRepository } from '../../domain/ports/driven/InventoryRepository';
import type { StockMovementRepository } from '../../domain/ports/driven/StockMovementRepository';
import type { StorageLocationRepository } from '../../domain/ports/driven/StorageLocationRepository';

export interface GetInventoryDashboardQuery {
  farmId: FarmId;
}

export interface InventoryItemDto {
  id: string;
  productName: string;
  category: string;
  currentQuantity: number;
  unit: string;
  minimumThreshold: number | null;
  averageCostPerUnit: number;
  totalValue: number;
  batchNumber: string | null;
  expiryDate: string | null;
}

export interface StockMovementDto {
  id: string;
  productName: string;
  category: string;
  type: string;
  direction: string;
  quantity: number;
  unit: string;
  totalCost: number | null;
  sourceType: string;
  createdAt: { seconds: number; nanoseconds: number };
  createdBy: string;
  notes: string | null;
}

export interface StorageLocationDto {
  id: string;
  name: string;
  type: string;
  capacity: number | null;
  capacityUnit: string | null;
  fuelType: string | null;
  currentLevel: number | null;
  lowLevelThreshold: number | null;
}

export interface CategorySummary {
  category: string;
  itemCount: number;
  totalValue: number;
}

export interface InventoryDashboardDto {
  items: InventoryItemDto[];
  recentMovements: StockMovementDto[];
  storageLocations: StorageLocationDto[];
  categorySummaries: CategorySummary[];
  alerts: { type: string; message: string; itemId: string }[];
}

export class GetInventoryDashboardHandler {
  constructor(
    private readonly inventoryRepo: InventoryRepository,
    private readonly movementRepo: StockMovementRepository,
    private readonly storageLocationRepo: StorageLocationRepository,
  ) {}

  async execute(query: GetInventoryDashboardQuery): Promise<InventoryDashboardDto> {
    const [items, movements, locations] = await Promise.all([
      this.inventoryRepo.findByFarmId(query.farmId),
      this.movementRepo.findByFarmId(query.farmId, { limit: 20 }),
      this.storageLocationRepo.findByFarmId(query.farmId),
    ]);

    // Map items
    const itemDtos: InventoryItemDto[] = items.map((i) => ({
      id: i.id as string,
      productName: i.productName,
      category: i.category,
      currentQuantity: i.currentQuantity,
      unit: i.unit,
      minimumThreshold: i.minimumThreshold,
      averageCostPerUnit: i.averageCostPerUnit,
      totalValue: i.totalValue,
      batchNumber: i.batchNumber,
      expiryDate: i.expiryDate,
    }));

    // Map movements
    const movementDtos: StockMovementDto[] = movements.map((m) => ({
      id: m.id as string,
      productName: m.productName,
      category: m.category,
      type: m.type,
      direction: m.direction,
      quantity: m.quantity,
      unit: m.unit,
      totalCost: m.totalCost,
      sourceType: m.sourceType,
      createdAt: m.createdAt as { seconds: number; nanoseconds: number },
      createdBy: m.createdBy,
      notes: m.notes,
    }));

    // Map storage locations
    const locationDtos: StorageLocationDto[] = locations.map((l) => ({
      id: l.id as string,
      name: l.name,
      type: l.locationType,
      capacity: l.capacity,
      capacityUnit: l.capacityUnit,
      fuelType: l.fuelType,
      currentLevel: l.currentLevel,
      lowLevelThreshold: l.lowLevelThreshold,
    }));

    // Category summaries
    const catMap = new Map<string, { count: number; value: number }>();
    for (const item of items) {
      const entry = catMap.get(item.category) ?? { count: 0, value: 0 };
      entry.count += 1;
      entry.value += item.totalValue;
      catMap.set(item.category, entry);
    }
    const categorySummaries: CategorySummary[] = Array.from(catMap.entries()).map(
      ([category, { count, value }]) => ({
        category,
        itemCount: count,
        totalValue: Math.round(value * 100) / 100,
      }),
    );

    // Alerts
    const alerts: InventoryDashboardDto['alerts'] = [];
    for (const item of items) {
      if (
        item.minimumThreshold !== null &&
        item.currentQuantity <= item.minimumThreshold
      ) {
        alerts.push({
          type: 'LOW_STOCK',
          message: `${item.productName}: ${item.currentQuantity} ${item.unit} (próg: ${item.minimumThreshold})`,
          itemId: item.id as string,
        });
      }
      if (item.expiryDate) {
        const expiry = new Date(item.expiryDate);
        const daysUntil = Math.ceil(
          (expiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24),
        );
        if (daysUntil <= 30 && daysUntil > 0) {
          alerts.push({
            type: 'EXPIRING_SOON',
            message: `${item.productName}: wygasa za ${daysUntil} dni`,
            itemId: item.id as string,
          });
        } else if (daysUntil <= 0) {
          alerts.push({
            type: 'EXPIRED',
            message: `${item.productName}: przeterminowany`,
            itemId: item.id as string,
          });
        }
      }
    }

    return {
      items: itemDtos,
      recentMovements: movementDtos,
      storageLocations: locationDtos,
      categorySummaries,
      alerts,
    };
  }
}
