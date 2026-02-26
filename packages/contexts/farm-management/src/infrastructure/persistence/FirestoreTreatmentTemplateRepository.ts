import type { Firestore } from 'firebase-admin/firestore';
import type {
  TreatmentTemplateId,
  TreatmentTypeId,
  FarmId,
  AccountId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import {
  createTreatmentTemplateId,
  createTreatmentTypeId,
  createFarmId,
  createProductId,
} from '@meteotrack/shared-kernel';
import { TreatmentTemplate } from '../../domain/entities/TreatmentTemplate';
import type { TreatmentTemplateProps, TemplateProduct } from '../../domain/entities/TreatmentTemplate';
import type { TreatmentCategory } from '../../domain/entities/Treatment';
import type { MeasureUnit } from '../../domain/entities/InventoryItem';
import type { TreatmentTemplateRepository } from '../../domain/ports/driven/TreatmentTemplateRepository';
import { treatmentTemplatesCol, treatmentTemplateDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore <-> Domain mapping
// ---------------------------------------------------------------------------

interface TemplateProductDocument {
  productId: string;
  productName: string;
  dosagePerHa: number;
  dosageUnit: string;
}

interface TreatmentTemplateDocument {
  farmId: string;
  name: string;
  treatmentTypeId: string;
  category: string;
  defaultProducts: TemplateProductDocument[];
  defaultBbchStage: string | null;
  defaultPurpose: string | null;
  notes: string | null;
  usageCount: number;
  lastUsedAt: { seconds: number; nanoseconds: number } | null;
  createdAt: { seconds: number; nanoseconds: number };
}

function templateProductToDocument(p: TemplateProduct): TemplateProductDocument {
  return {
    productId: p.productId as string,
    productName: p.productName,
    dosagePerHa: p.dosagePerHa,
    dosageUnit: p.dosageUnit,
  };
}

function templateProductToDomain(d: TemplateProductDocument): TemplateProduct {
  return {
    productId: createProductId(d.productId),
    productName: d.productName,
    dosagePerHa: d.dosagePerHa,
    dosageUnit: d.dosageUnit as MeasureUnit,
  };
}

function toDocument(t: TreatmentTemplate): TreatmentTemplateDocument {
  return {
    farmId: t.farmId as string,
    name: t.name,
    treatmentTypeId: t.treatmentTypeId as string,
    category: t.category,
    defaultProducts: t.defaultProducts.map(templateProductToDocument),
    defaultBbchStage: t.defaultBbchStage,
    defaultPurpose: t.defaultPurpose,
    notes: t.notes,
    usageCount: t.usageCount,
    lastUsedAt: t.lastUsedAt as { seconds: number; nanoseconds: number } | null,
    createdAt: t.createdAt as { seconds: number; nanoseconds: number },
  };
}

function toDomain(id: string, data: TreatmentTemplateDocument): TreatmentTemplate {
  const props: TreatmentTemplateProps = {
    farmId: createFarmId(data.farmId),
    name: data.name,
    treatmentTypeId: createTreatmentTypeId(data.treatmentTypeId),
    category: data.category as TreatmentCategory,
    defaultProducts: (data.defaultProducts ?? []).map(templateProductToDomain),
    defaultBbchStage: data.defaultBbchStage ?? null,
    defaultPurpose: data.defaultPurpose ?? null,
    notes: data.notes ?? null,
    usageCount: data.usageCount ?? 0,
    lastUsedAt: data.lastUsedAt as Timestamp | null,
    createdAt: data.createdAt as Timestamp,
  };
  return TreatmentTemplate.reconstitute(createTreatmentTemplateId(id), props);
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestoreTreatmentTemplateRepository implements TreatmentTemplateRepository {
  constructor(
    private readonly db: Firestore,
    private readonly accountId: AccountId,
    private readonly farmId: FarmId,
  ) {}

  async findById(id: TreatmentTemplateId): Promise<TreatmentTemplate | null> {
    const snap = await treatmentTemplateDoc(
      this.db, this.accountId, this.farmId, id as string,
    ).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as TreatmentTemplateDocument);
  }

  async save(template: TreatmentTemplate): Promise<void> {
    const ref = treatmentTemplateDoc(
      this.db, this.accountId, this.farmId, template.id as string,
    );
    await ref.set(toDocument(template), { merge: true });
  }

  async delete(id: TreatmentTemplateId): Promise<void> {
    await treatmentTemplateDoc(
      this.db, this.accountId, this.farmId, id as string,
    ).delete();
  }

  async findByFarmId(farmId: FarmId): Promise<TreatmentTemplate[]> {
    const snap = await treatmentTemplatesCol(this.db, this.accountId, farmId)
      .orderBy('usageCount', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as TreatmentTemplateDocument));
  }

  async findByFarmAndType(farmId: FarmId, typeId: TreatmentTypeId): Promise<TreatmentTemplate[]> {
    const snap = await treatmentTemplatesCol(this.db, this.accountId, farmId)
      .where('treatmentTypeId', '==', typeId as string)
      .orderBy('usageCount', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as TreatmentTemplateDocument));
  }
}
