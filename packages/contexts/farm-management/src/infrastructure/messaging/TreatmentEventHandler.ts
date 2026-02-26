import {
  createStockMovementId,
  createTimestamp,
} from '@meteotrack/shared-kernel';
import type { TreatmentCompleted } from '../../domain/events';
import type { FarmManagementDomainEvent } from '../../domain/events';
import type { InventoryRepository } from '../../domain/ports/driven/InventoryRepository';
import type { StockMovementRepository } from '../../domain/ports/driven/StockMovementRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import { StockMovement } from '../../domain/entities/StockMovement';
import type { ProductCategory, MeasureUnit } from '../../domain/entities/InventoryItem';

/**
 * Handles TreatmentCompleted events to deduct inventory.
 *
 * For each product in the completed treatment:
 *   1. Find the InventoryItem
 *   2. Remove the used quantity
 *   3. Create a StockMovement record (ACTIVITY / OUT)
 *   4. Publish inventory domain events (StockUpdated, LowStockAlert)
 */
export class TreatmentEventHandler {
  constructor(
    private readonly inventoryRepo: InventoryRepository,
    private readonly movementRepo: StockMovementRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async handleTreatmentCompleted(event: TreatmentCompleted): Promise<void> {
    const products = event.products ?? [];

    for (const product of products) {
      const item = await this.inventoryRepo.findById(product.inventoryItemId);
      if (!item) {
        // Item may have been deleted; skip deduction but log warning
        continue;
      }

      // Deduct stock (allow negative for backorder situations)
      item.removeStock(product.totalQuantity);
      await this.inventoryRepo.save(item);

      // Create stock movement record
      const now = createTimestamp();
      const movement = StockMovement.create({
        id: createStockMovementId(crypto.randomUUID()),
        inventoryItemId: product.inventoryItemId,
        farmId: event.farmId,
        productName: product.productName,
        category: product.category as ProductCategory,
        type: 'USAGE',
        direction: 'OUT',
        quantity: product.totalQuantity,
        unit: product.dosageUnit as MeasureUnit,
        unitCost: product.unitCost,
        totalCost: product.totalCost,
        sourceType: 'ACTIVITY',
        sourceId: event.treatmentId as string,
        fieldId: event.fieldIds[0] ?? null,
        notes: `Zabieg: ${event.treatmentId}`,
        createdAt: now,
        createdBy: 'system',
      });

      await this.movementRepo.save(movement);

      // Publish inventory domain events (e.g. LowStockAlert)
      const inventoryEvents = item.clearDomainEvents();
      if (inventoryEvents.length > 0) {
        await this.eventPublisher.publishMany(
          inventoryEvents as unknown as FarmManagementDomainEvent[],
        );
      }
    }
  }
}
