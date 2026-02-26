import type { Firestore, Query } from 'firebase-admin/firestore';
import type {
  StockMovementId,
  InventoryItemId,
  FarmId,
  FieldId,
  AccountId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import {
  createStockMovementId,
  createInventoryItemId,
  createFarmId,
  createFieldId,
} from '@meteotrack/shared-kernel';
import { StockMovement } from '../../domain/entities/StockMovement';
import type {
  StockMovementProps,
  StockMovementType,
  StockMovementDirection,
  StockMovementSourceType,
} from '../../domain/entities/StockMovement';
import type { ProductCategory, MeasureUnit } from '../../domain/entities/InventoryItem';
import type { StockMovementRepository } from '../../domain/ports/driven/StockMovementRepository';
import { stockMovementsCol, stockMovementDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore <-> Domain mapping
// ---------------------------------------------------------------------------

interface StockMovementDocument {
  inventoryItemId: string;
  farmId: string;
  productName: string;
  category: string;
  type: string;
  direction: string;
  quantity: number;
  unit: string;
  unitCost: number | null;
  totalCost: number | null;
  vatRate: number | null;
  sourceType: string;
  sourceId: string | null;
  fieldId: string | null;
  equipmentId: string | null;
  supplierName: string | null;
  invoiceNumber: string | null;
  createdAt: { seconds: number; nanoseconds: number };
  createdBy: string;
  notes: string | null;
}

function toDocument(m: StockMovement): StockMovementDocument {
  return {
    inventoryItemId: m.inventoryItemId as string,
    farmId: m.farmId as string,
    productName: m.productName,
    category: m.category,
    type: m.type,
    direction: m.direction,
    quantity: m.quantity,
    unit: m.unit,
    unitCost: m.unitCost,
    totalCost: m.totalCost,
    vatRate: m.vatRate,
    sourceType: m.sourceType,
    sourceId: m.sourceId,
    fieldId: m.fieldId as string | null,
    equipmentId: m.equipmentId,
    supplierName: m.supplierName,
    invoiceNumber: m.invoiceNumber,
    createdAt: m.createdAt as { seconds: number; nanoseconds: number },
    createdBy: m.createdBy,
    notes: m.notes,
  };
}

function toDomain(id: string, data: StockMovementDocument): StockMovement {
  const props: StockMovementProps = {
    inventoryItemId: createInventoryItemId(data.inventoryItemId),
    farmId: createFarmId(data.farmId),
    productName: data.productName,
    category: data.category as ProductCategory,
    type: data.type as StockMovementType,
    direction: data.direction as StockMovementDirection,
    quantity: data.quantity,
    unit: data.unit as MeasureUnit,
    unitCost: data.unitCost ?? null,
    totalCost: data.totalCost ?? null,
    vatRate: data.vatRate ?? null,
    sourceType: data.sourceType as StockMovementSourceType,
    sourceId: data.sourceId ?? null,
    fieldId: data.fieldId ? createFieldId(data.fieldId) : null,
    equipmentId: data.equipmentId ?? null,
    supplierName: data.supplierName ?? null,
    invoiceNumber: data.invoiceNumber ?? null,
    createdAt: data.createdAt as Timestamp,
    createdBy: data.createdBy,
    notes: data.notes ?? null,
  };
  return StockMovement.reconstitute(createStockMovementId(id), props);
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestoreStockMovementRepository implements StockMovementRepository {
  constructor(
    private readonly db: Firestore,
    private readonly accountId: AccountId,
    private readonly farmId: FarmId,
  ) {}

  async findById(id: StockMovementId): Promise<StockMovement | null> {
    const snap = await stockMovementDoc(this.db, this.accountId, this.farmId, id as string).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as StockMovementDocument);
  }

  async save(movement: StockMovement): Promise<void> {
    const ref = stockMovementDoc(this.db, this.accountId, this.farmId, movement.id as string);
    await ref.set(toDocument(movement), { merge: true });
  }

  async delete(id: StockMovementId): Promise<void> {
    await stockMovementDoc(this.db, this.accountId, this.farmId, id as string).delete();
  }

  async findByFarmId(
    farmId: FarmId,
    options?: { limit?: number; direction?: 'IN' | 'OUT'; category?: string },
  ): Promise<StockMovement[]> {
    let query: Query = stockMovementsCol(this.db, this.accountId, farmId)
      .orderBy('createdAt', 'desc');

    if (options?.direction) {
      query = query.where('direction', '==', options.direction);
    }
    if (options?.category) {
      query = query.where('category', '==', options.category);
    }
    if (options?.limit) {
      query = query.limit(options.limit);
    }

    const snap = await query.get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as StockMovementDocument));
  }
}
