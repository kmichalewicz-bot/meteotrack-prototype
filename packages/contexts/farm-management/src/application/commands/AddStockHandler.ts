import {
  createInventoryItemId,
  createStockMovementId,
  createTimestamp,
} from '@meteotrack/shared-kernel';
import type {
  FarmId,
  ProductId,
  StorageLocationId,
  InventoryItemId,
} from '@meteotrack/shared-kernel';
import { InventoryItem } from '../../domain/entities/InventoryItem';
import type { ProductCategory, MeasureUnit } from '../../domain/entities/InventoryItem';
import { StockMovement } from '../../domain/entities/StockMovement';
import type { StockMovementSourceType } from '../../domain/entities/StockMovement';
import type { FarmManagementDomainEvent } from '../../domain/events';
import type { InventoryRepository } from '../../domain/ports/driven/InventoryRepository';
import type { StockMovementRepository } from '../../domain/ports/driven/StockMovementRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import { InvalidQuantityError } from '../../domain/errors';

export interface AddStockCommand {
  farmId: FarmId;
  productId: ProductId;
  productName: string;
  category: ProductCategory;
  locationId: StorageLocationId;
  unit: MeasureUnit;
  quantity: number;
  unitCost: number;
  createdBy: string;
  supplierName?: string | null;
  invoiceNumber?: string | null;
  vatRate?: number | null;
  sourceType?: StockMovementSourceType;
  notes?: string | null;
  batchNumber?: string | null;
  expiryDate?: string | null;
}

export interface AddStockResult {
  inventoryItemId: InventoryItemId;
  movementId: string;
}

export class AddStockHandler {
  constructor(
    private readonly inventoryRepo: InventoryRepository,
    private readonly movementRepo: StockMovementRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(cmd: AddStockCommand): Promise<AddStockResult> {
    if (cmd.quantity <= 0) {
      throw new InvalidQuantityError('Quantity must be greater than 0');
    }
    if (cmd.unitCost < 0) {
      throw new InvalidQuantityError('Unit cost cannot be negative');
    }

    // Find existing item or create new one
    let item = await this.inventoryRepo.findByFarmAndProduct(cmd.farmId, cmd.productId);

    if (!item) {
      item = InventoryItem.create({
        id: createInventoryItemId(crypto.randomUUID()),
        farmId: cmd.farmId,
        productId: cmd.productId,
        productName: cmd.productName,
        category: cmd.category,
        locationId: cmd.locationId,
        unit: cmd.unit,
        batchNumber: cmd.batchNumber,
        expiryDate: cmd.expiryDate,
      });
    }

    item.addStock(cmd.quantity, cmd.unitCost);
    await this.inventoryRepo.save(item);

    // Create stock movement record
    const now = createTimestamp();
    const movement = StockMovement.create({
      id: createStockMovementId(crypto.randomUUID()),
      inventoryItemId: item.id,
      farmId: cmd.farmId,
      productName: cmd.productName,
      category: cmd.category,
      type: 'PURCHASE',
      direction: 'IN',
      quantity: cmd.quantity,
      unit: cmd.unit,
      unitCost: cmd.unitCost,
      totalCost: cmd.quantity * cmd.unitCost,
      vatRate: cmd.vatRate,
      sourceType: cmd.sourceType ?? 'MANUAL',
      supplierName: cmd.supplierName,
      invoiceNumber: cmd.invoiceNumber,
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
      inventoryItemId: item.id,
      movementId: movement.id as string,
    };
  }
}
