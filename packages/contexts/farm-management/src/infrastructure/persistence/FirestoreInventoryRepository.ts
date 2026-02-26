import type { Firestore } from 'firebase-admin/firestore';
import type {
  InventoryItemId,
  ProductId,
  FarmId,
  AccountId,
  StorageLocationId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import {
  createInventoryItemId,
  createProductId,
  createFarmId,
  createStorageLocationId,
} from '@meteotrack/shared-kernel';
import { InventoryItem } from '../../domain/entities/InventoryItem';
import type { InventoryItemProps, ProductCategory, MeasureUnit } from '../../domain/entities/InventoryItem';
import type { InventoryRepository } from '../../domain/ports/driven/InventoryRepository';
import { inventoryCol, inventoryDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore <-> Domain mapping
// ---------------------------------------------------------------------------

interface InventoryItemDocument {
  farmId: string;
  productId: string;
  productName: string;
  category: string;
  locationId: string;
  currentQuantity: number;
  unit: string;
  minimumThreshold: number | null;
  averageCostPerUnit: number;
  totalValue: number;
  batchNumber: string | null;
  expiryDate: string | null;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
}

function toDocument(item: InventoryItem): InventoryItemDocument {
  return {
    farmId: item.farmId as string,
    productId: item.productId as string,
    productName: item.productName,
    category: item.category,
    locationId: item.locationId as string,
    currentQuantity: item.currentQuantity,
    unit: item.unit,
    minimumThreshold: item.minimumThreshold,
    averageCostPerUnit: item.averageCostPerUnit,
    totalValue: item.totalValue,
    batchNumber: item.batchNumber,
    expiryDate: item.expiryDate,
    createdAt: item.createdAt as { seconds: number; nanoseconds: number },
    updatedAt: item.updatedAt as { seconds: number; nanoseconds: number },
  };
}

function toDomain(id: string, data: InventoryItemDocument): InventoryItem {
  const props: InventoryItemProps = {
    farmId: createFarmId(data.farmId),
    productId: createProductId(data.productId),
    productName: data.productName,
    category: data.category as ProductCategory,
    locationId: createStorageLocationId(data.locationId),
    currentQuantity: data.currentQuantity ?? 0,
    unit: data.unit as MeasureUnit,
    minimumThreshold: data.minimumThreshold ?? null,
    averageCostPerUnit: data.averageCostPerUnit ?? 0,
    totalValue: data.totalValue ?? 0,
    batchNumber: data.batchNumber ?? null,
    expiryDate: data.expiryDate ?? null,
    createdAt: data.createdAt as Timestamp,
    updatedAt: data.updatedAt as Timestamp,
  };
  return InventoryItem.reconstitute(createInventoryItemId(id), props);
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestoreInventoryRepository implements InventoryRepository {
  constructor(
    private readonly db: Firestore,
    private readonly accountId: AccountId,
    private readonly farmId: FarmId,
  ) {}

  async findById(id: InventoryItemId): Promise<InventoryItem | null> {
    const snap = await inventoryDoc(this.db, this.accountId, this.farmId, id as string).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as InventoryItemDocument);
  }

  async save(item: InventoryItem): Promise<void> {
    const ref = inventoryDoc(this.db, this.accountId, this.farmId, item.id as string);
    await ref.set(toDocument(item), { merge: true });
  }

  async delete(id: InventoryItemId): Promise<void> {
    await inventoryDoc(this.db, this.accountId, this.farmId, id as string).delete();
  }

  async findByFarmId(farmId: FarmId): Promise<InventoryItem[]> {
    const snap = await inventoryCol(this.db, this.accountId, farmId).get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as InventoryItemDocument));
  }

  async findByFarmAndProduct(farmId: FarmId, productId: ProductId): Promise<InventoryItem | null> {
    const snap = await inventoryCol(this.db, this.accountId, farmId)
      .where('productId', '==', productId as string)
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return toDomain(doc.id, doc.data() as InventoryItemDocument);
  }

  async findByFarmAndCategory(farmId: FarmId, category: ProductCategory): Promise<InventoryItem[]> {
    const snap = await inventoryCol(this.db, this.accountId, farmId)
      .where('category', '==', category)
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as InventoryItemDocument));
  }
}
