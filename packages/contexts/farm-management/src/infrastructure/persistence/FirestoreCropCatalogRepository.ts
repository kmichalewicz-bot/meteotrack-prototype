import type { Firestore } from 'firebase-admin/firestore';
import type { CropTypeConfig, CropVarietyConfig } from '../../domain/entities/CropCatalogConfig';
import type { CropCatalogRepository } from '../../domain/ports/driven/CropCatalogRepository';
import { cropCatalogCropTypesCol, cropCatalogCropTypeDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore <-> Domain mapping
// ---------------------------------------------------------------------------

interface CropTypeDocument {
  name: string;
  nameKey: string;
  group: string;
  isWinter: boolean;
  sowingMonthStart: number;
  sowingMonthEnd: number;
  harvestMonthStart: number;
  harvestMonthEnd: number;
  isActive: boolean;
  sortOrder: number;
  varieties: Array<{
    id: string;
    name: string;
    breeder?: string;
    yearRegistered?: number;
    isActive: boolean;
  }>;
}

function toDocument(crop: CropTypeConfig): CropTypeDocument {
  return {
    name: crop.name,
    nameKey: crop.nameKey,
    group: crop.group,
    isWinter: crop.isWinter,
    sowingMonthStart: crop.sowingMonthStart,
    sowingMonthEnd: crop.sowingMonthEnd,
    harvestMonthStart: crop.harvestMonthStart,
    harvestMonthEnd: crop.harvestMonthEnd,
    isActive: crop.isActive,
    sortOrder: crop.sortOrder,
    varieties: [...crop.varieties] as CropVarietyConfig[],
  };
}

function toDomain(id: string, data: CropTypeDocument): CropTypeConfig {
  return {
    id,
    name: data.name,
    nameKey: data.nameKey,
    group: data.group as CropTypeConfig['group'],
    isWinter: data.isWinter,
    sowingMonthStart: data.sowingMonthStart,
    sowingMonthEnd: data.sowingMonthEnd,
    harvestMonthStart: data.harvestMonthStart,
    harvestMonthEnd: data.harvestMonthEnd,
    isActive: data.isActive,
    sortOrder: data.sortOrder,
    varieties: data.varieties ?? [],
  };
}

// ---------------------------------------------------------------------------
// Repository implementation
// ---------------------------------------------------------------------------

export class FirestoreCropCatalogRepository implements CropCatalogRepository {
  constructor(private readonly db: Firestore) {}

  async listCropTypes(): Promise<CropTypeConfig[]> {
    const snap = await cropCatalogCropTypesCol(this.db)
      .orderBy('sortOrder', 'asc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as CropTypeDocument));
  }

  async saveCropType(crop: CropTypeConfig): Promise<void> {
    const ref = cropCatalogCropTypeDoc(this.db, crop.id);
    await ref.set(toDocument(crop), { merge: true });
  }

  async deleteCropType(id: string): Promise<void> {
    await cropCatalogCropTypeDoc(this.db, id).delete();
  }
}
