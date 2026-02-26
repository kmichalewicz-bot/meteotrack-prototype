import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  InventoryItemId,
  ProductId,
  FarmId,
  StorageLocationId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ProductCategory = 'FERTILIZER' | 'PPP' | 'SEED' | 'FUEL' | 'OTHER';

export type MeasureUnit = 'kg' | 'l' | 't' | 'szt' | 'js';

export interface InventoryItemProps {
  readonly farmId: FarmId;
  readonly productId: ProductId;
  readonly productName: string;
  readonly category: ProductCategory;
  readonly locationId: StorageLocationId;
  readonly currentQuantity: number;
  readonly unit: MeasureUnit;
  readonly minimumThreshold: number | null;
  readonly averageCostPerUnit: number;
  readonly totalValue: number;
  readonly batchNumber: string | null;
  readonly expiryDate: string | null;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeEventBase(eventType: string, aggregateId: string) {
  const now = new Date();
  return {
    eventId: crypto.randomUUID(),
    eventType,
    aggregateId,
    aggregateType: 'InventoryItem',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class InventoryItem extends AggregateRoot<InventoryItemId> {
  private props: InventoryItemProps;

  private constructor(id: InventoryItemId, props: InventoryItemProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate ---------------------------------------------

  static create(params: {
    id: InventoryItemId;
    farmId: FarmId;
    productId: ProductId;
    productName: string;
    category: ProductCategory;
    locationId: StorageLocationId;
    unit: MeasureUnit;
    minimumThreshold?: number | null;
    batchNumber?: string | null;
    expiryDate?: string | null;
  }): InventoryItem {
    const now = createTimestamp();

    const props: InventoryItemProps = {
      farmId: params.farmId,
      productId: params.productId,
      productName: params.productName,
      category: params.category,
      locationId: params.locationId,
      currentQuantity: 0,
      unit: params.unit,
      minimumThreshold: params.minimumThreshold ?? null,
      averageCostPerUnit: 0,
      totalValue: 0,
      batchNumber: params.batchNumber ?? null,
      expiryDate: params.expiryDate ?? null,
      createdAt: now,
      updatedAt: now,
    };

    return new InventoryItem(params.id, props);
  }

  // -- Factory: reconstitute from persistence -----------------------------

  static reconstitute(id: InventoryItemId, props: InventoryItemProps): InventoryItem {
    return new InventoryItem(id, props);
  }

  // -- Getters ------------------------------------------------------------

  get farmId(): FarmId { return this.props.farmId; }
  get productId(): ProductId { return this.props.productId; }
  get productName(): string { return this.props.productName; }
  get category(): ProductCategory { return this.props.category; }
  get locationId(): StorageLocationId { return this.props.locationId; }
  get currentQuantity(): number { return this.props.currentQuantity; }
  get unit(): MeasureUnit { return this.props.unit; }
  get minimumThreshold(): number | null { return this.props.minimumThreshold; }
  get averageCostPerUnit(): number { return this.props.averageCostPerUnit; }
  get totalValue(): number { return this.props.totalValue; }
  get batchNumber(): string | null { return this.props.batchNumber; }
  get expiryDate(): string | null { return this.props.expiryDate; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }

  // -- Commands -----------------------------------------------------------

  addStock(quantity: number, unitCost: number): void {
    const oldQuantity = this.props.currentQuantity;
    const oldTotalValue = this.props.totalValue;
    const newQuantity = oldQuantity + quantity;

    // Moving weighted average cost
    const newTotalValue = oldTotalValue + quantity * unitCost;
    const newAverageCost = newQuantity > 0
      ? newTotalValue / newQuantity
      : 0;

    this.props = {
      ...this.props,
      currentQuantity: newQuantity,
      averageCostPerUnit: Math.round(newAverageCost * 100) / 100,
      totalValue: Math.round(newTotalValue * 100) / 100,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('farm-management.inventory.StockUpdated', this.id as string),
      inventoryItemId: this.id,
      farmId: this.props.farmId,
      productName: this.props.productName,
      direction: 'IN',
      quantity,
      newQuantity: this.props.currentQuantity,
      cost: quantity * unitCost,
    });
  }

  removeStock(quantity: number): void {
    const newQuantity = this.props.currentQuantity - quantity;
    const newTotalValue = this.props.averageCostPerUnit * newQuantity;

    this.props = {
      ...this.props,
      currentQuantity: newQuantity,
      totalValue: Math.round(newTotalValue * 100) / 100,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('farm-management.inventory.StockUpdated', this.id as string),
      inventoryItemId: this.id,
      farmId: this.props.farmId,
      productName: this.props.productName,
      direction: 'OUT',
      quantity,
      newQuantity: this.props.currentQuantity,
      cost: quantity * this.props.averageCostPerUnit,
    });

    // Check low stock alert
    if (
      this.props.minimumThreshold !== null &&
      this.props.currentQuantity <= this.props.minimumThreshold
    ) {
      this.addDomainEvent({
        ...makeEventBase('farm-management.inventory.LowStockAlert', this.id as string),
        inventoryItemId: this.id,
        farmId: this.props.farmId,
        productName: this.props.productName,
        currentQuantity: this.props.currentQuantity,
        threshold: this.props.minimumThreshold,
      });
    }
  }

  adjustQuantity(newQuantity: number): void {
    const newTotalValue = this.props.averageCostPerUnit * newQuantity;

    this.props = {
      ...this.props,
      currentQuantity: newQuantity,
      totalValue: Math.round(newTotalValue * 100) / 100,
      updatedAt: createTimestamp(),
    };
  }

  updateThreshold(threshold: number | null): void {
    this.props = {
      ...this.props,
      minimumThreshold: threshold,
      updatedAt: createTimestamp(),
    };
  }
}
