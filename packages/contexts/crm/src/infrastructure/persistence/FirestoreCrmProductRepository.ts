import type { Firestore } from 'firebase-admin/firestore';
import type { CrmProductId, Timestamp } from '@meteotrack/shared-kernel';
import { createCrmProductId } from '@meteotrack/shared-kernel';
import { CrmProduct } from '../../domain/entities/CrmProduct';
import type {
  CrmProductProps,
  CrmProductCategory,
  CrmServiceType,
  PricingModel,
  CostComponentProps,
  CostComponentType,
  PriceTierProps,
  SeasonAvailability,
} from '../../domain/entities/CrmProduct';
import { productsCol, productDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore document shape
// ---------------------------------------------------------------------------

interface CrmProductDocument {
  name: string;
  shortName: string;
  description: string;
  category: string;
  pricingModel: string;
  basePrice: number;
  priceUnit: string;
  currency: string;
  vatRate: number;
  costComponents: Array<{
    type: string;
    name: string;
    costPerUnit: number;
    unit: string;
    externalPartnerId: string | null;
    notes: string | null;
  }>;
  totalCostPerUnit: number | null;
  marginPercent: number | null;
  tiers: Array<{
    minHa: number;
    maxHa: number;
    pricePerHa: number;
  }>;
  seasonalAvailability: string[];
  applicableCrops: string[];
  sku?: string | null;
  serviceType?: string | null;
  turnaroundDays?: number | null;
  isPerHa?: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
}

// ---------------------------------------------------------------------------
// Mapping helpers
// ---------------------------------------------------------------------------

function toDocument(product: CrmProduct): CrmProductDocument {
  return {
    name: product.name,
    shortName: product.shortName,
    description: product.description,
    category: product.category,
    pricingModel: product.pricingModel,
    basePrice: product.basePrice,
    priceUnit: product.priceUnit,
    currency: product.currency,
    vatRate: product.vatRate,
    costComponents: product.costComponents.map((c) => ({
      type: c.type,
      name: c.name,
      costPerUnit: c.costPerUnit,
      unit: c.unit,
      externalPartnerId: c.externalPartnerId,
      notes: c.notes,
    })),
    totalCostPerUnit: product.totalCostPerUnit,
    marginPercent: product.marginPercent,
    tiers: product.tiers.map((t) => ({
      minHa: t.minHa,
      maxHa: t.maxHa,
      pricePerHa: t.pricePerHa,
    })),
    seasonalAvailability: product.seasonalAvailability,
    applicableCrops: product.applicableCrops,
    sku: product.sku,
    serviceType: product.serviceType,
    turnaroundDays: product.turnaroundDays,
    isPerHa: product.isPerHa,
    isActive: product.isActive,
    sortOrder: product.sortOrder,
    createdAt: product.createdAt as { seconds: number; nanoseconds: number },
    updatedAt: product.updatedAt as { seconds: number; nanoseconds: number },
  };
}

/** Map old category values to new ones for backward compatibility. */
function mapLegacyCategory(raw: string): CrmProductCategory {
  const mapping: Record<string, CrmProductCategory> = {
    monitoring: 'precision_service',
    advisory: 'consulting',
    input: 'soil_supplement',
    lab_service: 'soil_analysis',
  };
  return (mapping[raw] ?? raw) as CrmProductCategory;
}

function toDomain(id: string, data: CrmProductDocument): CrmProduct {
  const costComponents: CostComponentProps[] = (data.costComponents ?? []).map((c) => ({
    type: (c.type ?? 'other') as CostComponentType,
    name: c.name,
    costPerUnit: c.costPerUnit,
    unit: c.unit,
    externalPartnerId: c.externalPartnerId ?? null,
    notes: c.notes ?? null,
  }));

  const tiers: PriceTierProps[] = (data.tiers ?? []).map((t) => ({
    minHa: t.minHa,
    maxHa: t.maxHa,
    pricePerHa: t.pricePerHa,
  }));

  const props: CrmProductProps = {
    name: data.name,
    shortName: data.shortName ?? '',
    description: data.description ?? '',
    category: mapLegacyCategory(data.category ?? 'soil_analysis'),
    pricingModel: (data.pricingModel ?? 'per_hectare') as PricingModel,
    basePrice: data.basePrice ?? 0,
    priceUnit: data.priceUnit ?? 'PLN/ha',
    currency: 'PLN',
    vatRate: data.vatRate ?? 0.23,
    costComponents,
    totalCostPerUnit: data.totalCostPerUnit ?? null,
    marginPercent: data.marginPercent ?? null,
    tiers,
    seasonalAvailability: (data.seasonalAvailability ?? []) as SeasonAvailability[],
    applicableCrops: data.applicableCrops ?? [],
    sku: data.sku ?? null,
    serviceType: (data.serviceType ?? null) as CrmServiceType | null,
    turnaroundDays: data.turnaroundDays ?? null,
    isPerHa: data.isPerHa ?? false,
    isActive: data.isActive ?? true,
    sortOrder: data.sortOrder ?? 0,
    createdAt: data.createdAt as Timestamp,
    updatedAt: data.updatedAt as Timestamp,
  };

  return CrmProduct.reconstitute(createCrmProductId(id), props);
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestoreCrmProductRepository {
  constructor(private readonly db: Firestore) {}

  async findById(id: CrmProductId): Promise<CrmProduct | null> {
    const snap = await productDoc(this.db, id as string).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as CrmProductDocument);
  }

  async save(product: CrmProduct): Promise<void> {
    const ref = productDoc(this.db, product.id as string);
    await ref.set(toDocument(product), { merge: true });
  }

  async delete(id: CrmProductId): Promise<void> {
    await productDoc(this.db, id as string).delete();
  }

  async listActive(): Promise<CrmProduct[]> {
    const snap = await productsCol(this.db)
      .where('isActive', '==', true)
      .orderBy('name')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as CrmProductDocument));
  }

  async findBySku(sku: string): Promise<CrmProduct | null> {
    const snap = await productsCol(this.db)
      .where('sku', '==', sku)
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return toDomain(doc.id, doc.data() as CrmProductDocument);
  }
}
