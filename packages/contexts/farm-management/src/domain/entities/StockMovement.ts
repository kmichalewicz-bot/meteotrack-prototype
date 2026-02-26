import { Entity } from '@meteotrack/shared-kernel';
import type {
  StockMovementId,
  InventoryItemId,
  FarmId,
  FieldId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import type { ProductCategory, MeasureUnit } from './InventoryItem';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type StockMovementType =
  | 'PURCHASE'
  | 'USAGE'
  | 'ADJUSTMENT'
  | 'TRANSFER'
  | 'DISPOSAL'
  | 'RETURN';

export type StockMovementDirection = 'IN' | 'OUT';

export type StockMovementSourceType =
  | 'MANUAL'
  | 'ACTIVITY'
  | 'KSEF'
  | 'OCR'
  | 'EXCEL'
  | 'MARKETPLACE';

export interface StockMovementProps {
  readonly inventoryItemId: InventoryItemId;
  readonly farmId: FarmId;
  readonly productName: string;
  readonly category: ProductCategory;
  readonly type: StockMovementType;
  readonly direction: StockMovementDirection;
  readonly quantity: number;
  readonly unit: MeasureUnit;
  readonly unitCost: number | null;
  readonly totalCost: number | null;
  readonly vatRate: number | null;
  readonly sourceType: StockMovementSourceType;
  readonly sourceId: string | null;
  readonly fieldId: FieldId | null;
  readonly equipmentId: string | null;
  readonly supplierName: string | null;
  readonly invoiceNumber: string | null;
  readonly createdAt: Timestamp;
  readonly createdBy: string;
  readonly notes: string | null;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class StockMovement extends Entity<StockMovementId> {
  private props: StockMovementProps;

  private constructor(id: StockMovementId, props: StockMovementProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity ------------------------------------------------

  static create(params: {
    id: StockMovementId;
    inventoryItemId: InventoryItemId;
    farmId: FarmId;
    productName: string;
    category: ProductCategory;
    type: StockMovementType;
    direction: StockMovementDirection;
    quantity: number;
    unit: MeasureUnit;
    createdAt: Timestamp;
    createdBy: string;
    unitCost?: number | null;
    totalCost?: number | null;
    vatRate?: number | null;
    sourceType?: StockMovementSourceType;
    sourceId?: string | null;
    fieldId?: FieldId | null;
    equipmentId?: string | null;
    supplierName?: string | null;
    invoiceNumber?: string | null;
    notes?: string | null;
  }): StockMovement {
    const props: StockMovementProps = {
      inventoryItemId: params.inventoryItemId,
      farmId: params.farmId,
      productName: params.productName,
      category: params.category,
      type: params.type,
      direction: params.direction,
      quantity: params.quantity,
      unit: params.unit,
      unitCost: params.unitCost ?? null,
      totalCost: params.totalCost ?? null,
      vatRate: params.vatRate ?? null,
      sourceType: params.sourceType ?? 'MANUAL',
      sourceId: params.sourceId ?? null,
      fieldId: params.fieldId ?? null,
      equipmentId: params.equipmentId ?? null,
      supplierName: params.supplierName ?? null,
      invoiceNumber: params.invoiceNumber ?? null,
      createdAt: params.createdAt,
      createdBy: params.createdBy,
      notes: params.notes ?? null,
    };

    return new StockMovement(params.id, props);
  }

  // -- Factory: reconstitute from persistence -----------------------------

  static reconstitute(id: StockMovementId, props: StockMovementProps): StockMovement {
    return new StockMovement(id, props);
  }

  // -- Getters ------------------------------------------------------------

  get inventoryItemId(): InventoryItemId { return this.props.inventoryItemId; }
  get farmId(): FarmId { return this.props.farmId; }
  get productName(): string { return this.props.productName; }
  get category(): ProductCategory { return this.props.category; }
  get type(): StockMovementType { return this.props.type; }
  get direction(): StockMovementDirection { return this.props.direction; }
  get quantity(): number { return this.props.quantity; }
  get unit(): MeasureUnit { return this.props.unit; }
  get unitCost(): number | null { return this.props.unitCost; }
  get totalCost(): number | null { return this.props.totalCost; }
  get vatRate(): number | null { return this.props.vatRate; }
  get sourceType(): StockMovementSourceType { return this.props.sourceType; }
  get sourceId(): string | null { return this.props.sourceId; }
  get fieldId(): FieldId | null { return this.props.fieldId; }
  get equipmentId(): string | null { return this.props.equipmentId; }
  get supplierName(): string | null { return this.props.supplierName; }
  get invoiceNumber(): string | null { return this.props.invoiceNumber; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get createdBy(): string { return this.props.createdBy; }
  get notes(): string | null { return this.props.notes; }
}
