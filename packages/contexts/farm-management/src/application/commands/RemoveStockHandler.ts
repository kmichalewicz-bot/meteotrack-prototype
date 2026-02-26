import {
  createStockMovementId,
  createTimestamp,
} from '@meteotrack/shared-kernel';
import type {
  FarmId,
  InventoryItemId,
  FieldId,
} from '@meteotrack/shared-kernel';
import type { StockMovementSourceType } from '../../domain/entities/StockMovement';
import { StockMovement } from '../../domain/entities/StockMovement';
import type { FarmManagementDomainEvent } from '../../domain/events';
import type { InventoryRepository } from '../../domain/ports/driven/InventoryRepository';
import type { StockMovementRepository } from '../../domain/ports/driven/StockMovementRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import {
  InventoryItemNotFoundError,
  InsufficientStockError,
  InvalidQuantityError,
} from '../../domain/errors';

export interface RemoveStockCommand {
  farmId: FarmId;
  inventoryItemId: InventoryItemId;
  quantity: number;
  createdBy: string;
  fieldId?: FieldId | null;
  equipmentId?: string | null;
  sourceType?: StockMovementSourceType;
  notes?: string | null;
}

export interface RemoveStockResult {
  movementId: string;
  newQuantity: number;
}

export class RemoveStockHandler {
  constructor(
    private readonly inventoryRepo: InventoryRepository,
    private readonly movementRepo: StockMovementRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(cmd: RemoveStockCommand): Promise<RemoveStockResult> {
    if (cmd.quantity <= 0) {
      throw new InvalidQuantityError('Quantity must be greater than 0');
    }

    const item = await this.inventoryRepo.findById(cmd.inventoryItemId);
    if (!item) {
      throw new InventoryItemNotFoundError(cmd.inventoryItemId as string);
    }

    if (item.currentQuantity < cmd.quantity) {
      throw new InsufficientStockError(
        item.productName,
        cmd.quantity,
        item.currentQuantity,
      );
    }

    item.removeStock(cmd.quantity);
    await this.inventoryRepo.save(item);

    // Create stock movement record
    const now = createTimestamp();
    const movement = StockMovement.create({
      id: createStockMovementId(crypto.randomUUID()),
      inventoryItemId: item.id,
      farmId: cmd.farmId,
      productName: item.productName,
      category: item.category,
      type: 'USAGE',
      direction: 'OUT',
      quantity: cmd.quantity,
      unit: item.unit,
      unitCost: item.averageCostPerUnit,
      totalCost: cmd.quantity * item.averageCostPerUnit,
      sourceType: cmd.sourceType ?? 'MANUAL',
      fieldId: cmd.fieldId,
      equipmentId: cmd.equipmentId,
      notes: cmd.notes,
      createdAt: now,
      createdBy: cmd.createdBy,
    });

    await this.movementRepo.save(movement);

    // Publish domain events
    const events = item.clearDomainEvents();
    await this.eventPublisher.publishMany(
      events as unknown as FarmManagementDomainEvent[],
    );

    return {
      movementId: movement.id as string,
      newQuantity: item.currentQuantity,
    };
  }
}
