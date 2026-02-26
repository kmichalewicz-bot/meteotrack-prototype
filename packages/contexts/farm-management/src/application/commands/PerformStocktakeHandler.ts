import {
  createStockMovementId,
  createTimestamp,
} from '@meteotrack/shared-kernel';
import type { FarmId, InventoryItemId } from '@meteotrack/shared-kernel';
import { StockMovement } from '../../domain/entities/StockMovement';
import type { FarmManagementDomainEvent, StocktakeCompleted } from '../../domain/events';
import type { InventoryRepository } from '../../domain/ports/driven/InventoryRepository';
import type { StockMovementRepository } from '../../domain/ports/driven/StockMovementRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import { InventoryItemNotFoundError, InvalidQuantityError } from '../../domain/errors';

export interface StocktakeAdjustment {
  inventoryItemId: InventoryItemId;
  newQuantity: number;
}

export interface PerformStocktakeCommand {
  farmId: FarmId;
  adjustments: StocktakeAdjustment[];
  createdBy: string;
  notes?: string | null;
}

export interface PerformStocktakeResult {
  adjustmentCount: number;
}

export class PerformStocktakeHandler {
  constructor(
    private readonly inventoryRepo: InventoryRepository,
    private readonly movementRepo: StockMovementRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(cmd: PerformStocktakeCommand): Promise<PerformStocktakeResult> {
    const now = createTimestamp();
    const eventAdjustments: StocktakeCompleted['adjustments'][number][] = [];

    for (const adj of cmd.adjustments) {
      if (adj.newQuantity < 0) {
        throw new InvalidQuantityError('Stocktake quantity cannot be negative');
      }

      const item = await this.inventoryRepo.findById(adj.inventoryItemId);
      if (!item) {
        throw new InventoryItemNotFoundError(adj.inventoryItemId as string);
      }

      const previousQuantity = item.currentQuantity;
      if (previousQuantity === adj.newQuantity) continue;

      item.adjustQuantity(adj.newQuantity);
      await this.inventoryRepo.save(item);

      // Create adjustment movement
      const diff = adj.newQuantity - previousQuantity;
      const movement = StockMovement.create({
        id: createStockMovementId(crypto.randomUUID()),
        inventoryItemId: item.id,
        farmId: cmd.farmId,
        productName: item.productName,
        category: item.category,
        type: 'ADJUSTMENT',
        direction: diff > 0 ? 'IN' : 'OUT',
        quantity: Math.abs(diff),
        unit: item.unit,
        sourceType: 'MANUAL',
        notes: cmd.notes ?? `Stocktake adjustment: ${previousQuantity} → ${adj.newQuantity}`,
        createdAt: now,
        createdBy: cmd.createdBy,
      });

      await this.movementRepo.save(movement);

      eventAdjustments.push({
        inventoryItemId: item.id as string,
        productName: item.productName,
        previousQuantity,
        newQuantity: adj.newQuantity,
      });
    }

    // Publish StocktakeCompleted event
    if (eventAdjustments.length > 0) {
      const event: StocktakeCompleted = {
        eventType: 'farm-management.inventory.StocktakeCompleted',
        occurredAt: now,
        aggregateId: cmd.farmId as string,
        farmId: cmd.farmId,
        adjustments: eventAdjustments,
      };
      await this.eventPublisher.publish(event as unknown as FarmManagementDomainEvent);
    }

    return { adjustmentCount: eventAdjustments.length };
  }
}
