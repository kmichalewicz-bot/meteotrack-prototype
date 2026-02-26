import type { Firestore, Query } from 'firebase-admin/firestore';
import type {
  TreatmentId,
  TreatmentTypeId,
  FarmId,
  FieldId,
  AccountId,
  InventoryItemId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import {
  createTreatmentId,
  createTreatmentTypeId,
  createFarmId,
  createFieldId,
  createAccountId,
  createInventoryItemId,
} from '@meteotrack/shared-kernel';
import { Treatment } from '../../domain/entities/Treatment';
import type {
  TreatmentProps,
  TreatmentStatus,
  TreatmentCategory,
  TreatmentProduct,
  WeatherSnapshot,
} from '../../domain/entities/Treatment';
import type { ProductCategory, MeasureUnit } from '../../domain/entities/InventoryItem';
import type { TreatmentRepository } from '../../domain/ports/driven/TreatmentRepository';
import { treatmentsCol, treatmentDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore <-> Domain mapping
// ---------------------------------------------------------------------------

interface TreatmentProductDocument {
  inventoryItemId: string;
  productName: string;
  category: string;
  registrationNumber: string | null;
  dosagePerHa: number;
  dosageUnit: string;
  totalQuantity: number;
  unitCost: number;
  totalCost: number;
}

interface TreatmentDocument {
  farmId: string;
  accountId: string;
  seasonYear: number;
  treatmentTypeId: string;
  treatmentTypeName: string;
  category: string;
  status: string;
  fieldIds: string[];
  fieldNames: string[];
  treatedAreaHa: number;
  bufferZoneHa: number | null;
  cropName: string | null;
  cropVariety: string | null;
  bbchStage: string | null;
  treatmentPurpose: string | null;
  targetOrganism: string | null;
  products: TreatmentProductDocument[];
  totalCost: number;
  costPerHa: number;
  equipmentId: string | null;
  equipmentName: string | null;
  operatorName: string | null;
  operatorId: string | null;
  weather: WeatherSnapshot | null;
  plannedDate: string | null;
  startedAt: { seconds: number; nanoseconds: number } | null;
  completedAt: { seconds: number; nanoseconds: number } | null;
  duration: number | null;
  photoUrls: string[];
  notes: string | null;
  recommendationId: string | null;
  sourceType: string;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
  createdBy: string;
  approvedBy: string | null;
  approvedAt: { seconds: number; nanoseconds: number } | null;
}

function productToDocument(p: TreatmentProduct): TreatmentProductDocument {
  return {
    inventoryItemId: p.inventoryItemId as string,
    productName: p.productName,
    category: p.category,
    registrationNumber: p.registrationNumber,
    dosagePerHa: p.dosagePerHa,
    dosageUnit: p.dosageUnit,
    totalQuantity: p.totalQuantity,
    unitCost: p.unitCost,
    totalCost: p.totalCost,
  };
}

function productToDomain(d: TreatmentProductDocument): TreatmentProduct {
  return {
    inventoryItemId: createInventoryItemId(d.inventoryItemId),
    productName: d.productName,
    category: d.category as ProductCategory,
    registrationNumber: d.registrationNumber ?? null,
    dosagePerHa: d.dosagePerHa,
    dosageUnit: d.dosageUnit as MeasureUnit,
    totalQuantity: d.totalQuantity,
    unitCost: d.unitCost,
    totalCost: d.totalCost,
  };
}

function toDocument(t: Treatment): TreatmentDocument {
  return {
    farmId: t.farmId as string,
    accountId: t.accountId as string,
    seasonYear: t.seasonYear,
    treatmentTypeId: t.treatmentTypeId as string,
    treatmentTypeName: t.treatmentTypeName,
    category: t.category,
    status: t.status,
    fieldIds: t.fieldIds.map((id) => id as string),
    fieldNames: [...t.fieldNames],
    treatedAreaHa: t.treatedAreaHa,
    bufferZoneHa: t.bufferZoneHa,
    cropName: t.cropName,
    cropVariety: t.cropVariety,
    bbchStage: t.bbchStage,
    treatmentPurpose: t.treatmentPurpose,
    targetOrganism: t.targetOrganism,
    products: t.products.map(productToDocument),
    totalCost: t.totalCost,
    costPerHa: t.costPerHa,
    equipmentId: t.equipmentId,
    equipmentName: t.equipmentName,
    operatorName: t.operatorName,
    operatorId: t.operatorId,
    weather: t.weather,
    plannedDate: t.plannedDate,
    startedAt: t.startedAt as { seconds: number; nanoseconds: number } | null,
    completedAt: t.completedAt as { seconds: number; nanoseconds: number } | null,
    duration: t.duration,
    photoUrls: [...t.photoUrls],
    notes: t.notes,
    recommendationId: t.recommendationId,
    sourceType: t.sourceType,
    createdAt: t.createdAt as { seconds: number; nanoseconds: number },
    updatedAt: t.updatedAt as { seconds: number; nanoseconds: number },
    createdBy: t.createdBy,
    approvedBy: t.approvedBy,
    approvedAt: t.approvedAt as { seconds: number; nanoseconds: number } | null,
  };
}

function toDomain(id: string, data: TreatmentDocument): Treatment {
  const props: TreatmentProps = {
    farmId: createFarmId(data.farmId),
    accountId: createAccountId(data.accountId),
    seasonYear: data.seasonYear,
    treatmentTypeId: createTreatmentTypeId(data.treatmentTypeId),
    treatmentTypeName: data.treatmentTypeName,
    category: data.category as TreatmentCategory,
    status: data.status as TreatmentStatus,
    fieldIds: (data.fieldIds ?? []).map(createFieldId),
    fieldNames: data.fieldNames ?? [],
    treatedAreaHa: data.treatedAreaHa ?? 0,
    bufferZoneHa: data.bufferZoneHa ?? null,
    cropName: data.cropName ?? null,
    cropVariety: data.cropVariety ?? null,
    bbchStage: data.bbchStage ?? null,
    treatmentPurpose: data.treatmentPurpose ?? null,
    targetOrganism: data.targetOrganism ?? null,
    products: (data.products ?? []).map(productToDomain),
    totalCost: data.totalCost ?? 0,
    costPerHa: data.costPerHa ?? 0,
    equipmentId: data.equipmentId ?? null,
    equipmentName: data.equipmentName ?? null,
    operatorName: data.operatorName ?? null,
    operatorId: data.operatorId ?? null,
    weather: data.weather ?? null,
    plannedDate: data.plannedDate ?? null,
    startedAt: data.startedAt as Timestamp | null,
    completedAt: data.completedAt as Timestamp | null,
    duration: data.duration ?? null,
    photoUrls: data.photoUrls ?? [],
    notes: data.notes ?? null,
    recommendationId: data.recommendationId ?? null,
    sourceType: (data.sourceType ?? 'manual') as TreatmentProps['sourceType'],
    createdAt: data.createdAt as Timestamp,
    updatedAt: data.updatedAt as Timestamp,
    createdBy: data.createdBy,
    approvedBy: data.approvedBy ?? null,
    approvedAt: data.approvedAt as Timestamp | null,
  };

  return Treatment.reconstitute(createTreatmentId(id), props);
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestoreTreatmentRepository implements TreatmentRepository {
  constructor(
    private readonly db: Firestore,
    private readonly accountId: AccountId,
    private readonly farmId: FarmId,
  ) {}

  async findById(id: TreatmentId): Promise<Treatment | null> {
    const snap = await treatmentDoc(this.db, this.accountId, this.farmId, id as string).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as TreatmentDocument);
  }

  async save(treatment: Treatment): Promise<void> {
    const ref = treatmentDoc(this.db, this.accountId, this.farmId, treatment.id as string);
    await ref.set(toDocument(treatment), { merge: true });
  }

  async delete(id: TreatmentId): Promise<void> {
    await treatmentDoc(this.db, this.accountId, this.farmId, id as string).delete();
  }

  async findByFarmId(farmId: FarmId): Promise<Treatment[]> {
    const snap = await treatmentsCol(this.db, this.accountId, farmId)
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as TreatmentDocument));
  }

  async findByFieldId(fieldId: FieldId): Promise<Treatment[]> {
    const snap = await treatmentsCol(this.db, this.accountId, this.farmId)
      .where('fieldIds', 'array-contains', fieldId as string)
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as TreatmentDocument));
  }

  async findByFarmAndStatus(farmId: FarmId, status: TreatmentStatus): Promise<Treatment[]> {
    const snap = await treatmentsCol(this.db, this.accountId, farmId)
      .where('status', '==', status)
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as TreatmentDocument));
  }

  async findByFarmAndSeason(farmId: FarmId, seasonYear: number): Promise<Treatment[]> {
    const snap = await treatmentsCol(this.db, this.accountId, farmId)
      .where('seasonYear', '==', seasonYear)
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as TreatmentDocument));
  }

  async findByFarmSeasonAndCategory(
    farmId: FarmId,
    seasonYear: number,
    category: TreatmentCategory,
  ): Promise<Treatment[]> {
    const snap = await treatmentsCol(this.db, this.accountId, farmId)
      .where('seasonYear', '==', seasonYear)
      .where('category', '==', category)
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as TreatmentDocument));
  }
}
