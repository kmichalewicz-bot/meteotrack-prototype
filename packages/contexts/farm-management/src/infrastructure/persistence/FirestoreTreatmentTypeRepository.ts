import type { Firestore } from 'firebase-admin/firestore';
import type {
  TreatmentTypeId,
  FarmId,
  AccountId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import {
  createTreatmentTypeId,
  createFarmId,
} from '@meteotrack/shared-kernel';
import { TreatmentType } from '../../domain/entities/TreatmentType';
import type { TreatmentTypeProps } from '../../domain/entities/TreatmentType';
import type { TreatmentCategory } from '../../domain/entities/Treatment';
import type { TreatmentTypeRepository } from '../../domain/ports/driven/TreatmentTypeRepository';
import {
  treatmentTypesCol,
  treatmentTypeDoc,
  farmTreatmentTypesCol,
  farmTreatmentTypeDoc,
} from './collections';

// ---------------------------------------------------------------------------
// Firestore <-> Domain mapping
// ---------------------------------------------------------------------------

interface TreatmentTypeDocument {
  farmId: string | null;
  name: string;
  category: string;
  icon: string;
  color: string;
  requiresProduct: boolean;
  requiresDosage: boolean;
  requiresSorCompliance: boolean;
  isActive: boolean;
  sortOrder: number;
  isCustom: boolean;
  createdAt: { seconds: number; nanoseconds: number };
}

function toDocument(t: TreatmentType): TreatmentTypeDocument {
  return {
    farmId: t.farmId as string | null,
    name: t.name,
    category: t.category,
    icon: t.icon,
    color: t.color,
    requiresProduct: t.requiresProduct,
    requiresDosage: t.requiresDosage,
    requiresSorCompliance: t.requiresSorCompliance,
    isActive: t.isActive,
    sortOrder: t.sortOrder,
    isCustom: t.isCustom,
    createdAt: t.createdAt as { seconds: number; nanoseconds: number },
  };
}

function toDomain(id: string, data: TreatmentTypeDocument): TreatmentType {
  const props: TreatmentTypeProps = {
    farmId: data.farmId ? createFarmId(data.farmId) : null,
    name: data.name,
    category: data.category as TreatmentCategory,
    icon: data.icon,
    color: data.color,
    requiresProduct: data.requiresProduct ?? false,
    requiresDosage: data.requiresDosage ?? false,
    requiresSorCompliance: data.requiresSorCompliance ?? false,
    isActive: data.isActive ?? true,
    sortOrder: data.sortOrder ?? 0,
    isCustom: data.isCustom ?? false,
    createdAt: data.createdAt as Timestamp,
  };
  return TreatmentType.reconstitute(createTreatmentTypeId(id), props);
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestoreTreatmentTypeRepository implements TreatmentTypeRepository {
  constructor(
    private readonly db: Firestore,
    private readonly accountId: AccountId,
    private readonly farmId: FarmId,
  ) {}

  async findById(id: TreatmentTypeId): Promise<TreatmentType | null> {
    // Check farm-specific first, then system defaults
    const farmSnap = await farmTreatmentTypeDoc(
      this.db, this.accountId, this.farmId, id as string,
    ).get();
    if (farmSnap.exists) {
      return toDomain(farmSnap.id, farmSnap.data() as TreatmentTypeDocument);
    }

    const sysSnap = await treatmentTypeDoc(this.db, id as string).get();
    if (sysSnap.exists) {
      return toDomain(sysSnap.id, sysSnap.data() as TreatmentTypeDocument);
    }

    return null;
  }

  async save(treatmentType: TreatmentType): Promise<void> {
    if (treatmentType.isCustom || treatmentType.farmId !== null) {
      const ref = farmTreatmentTypeDoc(
        this.db, this.accountId, this.farmId, treatmentType.id as string,
      );
      await ref.set(toDocument(treatmentType), { merge: true });
    } else {
      const ref = treatmentTypeDoc(this.db, treatmentType.id as string);
      await ref.set(toDocument(treatmentType), { merge: true });
    }
  }

  async delete(id: TreatmentTypeId): Promise<void> {
    await farmTreatmentTypeDoc(
      this.db, this.accountId, this.farmId, id as string,
    ).delete();
  }

  async findSystemDefaults(): Promise<TreatmentType[]> {
    const snap = await treatmentTypesCol(this.db)
      .where('isActive', '==', true)
      .orderBy('sortOrder')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as TreatmentTypeDocument));
  }

  async findByFarmId(farmId: FarmId): Promise<TreatmentType[]> {
    const snap = await farmTreatmentTypesCol(this.db, this.accountId, farmId)
      .orderBy('sortOrder')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as TreatmentTypeDocument));
  }

  async findActiveByFarm(farmId: FarmId): Promise<TreatmentType[]> {
    // Merge system defaults + farm-specific custom types
    const [systemTypes, farmTypes] = await Promise.all([
      this.findSystemDefaults(),
      this.findByFarmId(farmId),
    ]);

    const farmTypeIds = new Set(farmTypes.map((t) => t.id as string));
    const systemOnly = systemTypes.filter((t) => !farmTypeIds.has(t.id as string));

    return [...systemOnly, ...farmTypes]
      .filter((t) => t.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async findByCategory(category: TreatmentCategory): Promise<TreatmentType[]> {
    const snap = await treatmentTypesCol(this.db)
      .where('category', '==', category)
      .where('isActive', '==', true)
      .orderBy('sortOrder')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as TreatmentTypeDocument));
  }
}
