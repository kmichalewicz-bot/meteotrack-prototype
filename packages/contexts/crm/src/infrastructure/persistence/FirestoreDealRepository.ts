import type { Firestore } from 'firebase-admin/firestore';
import type {
  DealId,
  CompanyId,
  ContactId,
  PipelineId,
  PipelineStageId,
  UserId,
  CrmProductId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import {
  createDealId,
  createCompanyId,
  createContactId,
  createPipelineId,
  createPipelineStageId,
  createUserId,
  createCrmProductId,
} from '@meteotrack/shared-kernel';
import { Deal } from '../../domain/entities/Deal';
import type { DealProps, DealStatus, DealLineItemProps } from '../../domain/entities/Deal';
import { dealsCol, dealDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore document shape
// ---------------------------------------------------------------------------

interface DealLineItemData {
  id: string;
  productId: string;
  productName: string;
  farmName: string | null;
  farmHectares: number | null;
  quantity: number;
  quantityUnit: string;
  unitPrice: number;
  unitCost: number | null;
  discountPercent: number;
  totalNet: number;
  totalCost: number | null;
  marginNet: number | null;
  sortOrder: number;
}

interface DealDocument {
  name: string;
  companyId: string;
  contactId: string;
  pipelineId: string;
  stageId: string;
  value: number;
  currency: string;
  season: string;
  expectedCloseDate: { seconds: number; nanoseconds: number } | null;
  stageEnteredAt: { seconds: number; nanoseconds: number };
  lineItems: DealLineItemData[];
  ownerId: string;
  lostReason: string | null;
  notes: string | null;
  tags: string[];
  status: string;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
}

// ---------------------------------------------------------------------------
// Mapping helpers
// ---------------------------------------------------------------------------

function toDocument(deal: Deal): DealDocument {
  return {
    name: deal.name,
    companyId: deal.companyId as string,
    contactId: deal.contactId as string,
    pipelineId: deal.pipelineId as string,
    stageId: deal.stageId as string,
    value: deal.value,
    currency: deal.currency,
    season: deal.season,
    expectedCloseDate: deal.expectedCloseDate as { seconds: number; nanoseconds: number } | null,
    stageEnteredAt: deal.stageEnteredAt as { seconds: number; nanoseconds: number },
    lineItems: deal.lineItems.map((li) => ({
      id: li.id,
      productId: li.productId as string,
      productName: li.productName,
      farmName: li.farmName,
      farmHectares: li.farmHectares,
      quantity: li.quantity,
      quantityUnit: li.quantityUnit,
      unitPrice: li.unitPrice,
      unitCost: li.unitCost,
      discountPercent: li.discountPercent,
      totalNet: li.totalNet,
      totalCost: li.totalCost,
      marginNet: li.marginNet,
      sortOrder: li.sortOrder,
    })),
    ownerId: deal.ownerId as string,
    lostReason: deal.lostReason,
    notes: deal.notes,
    tags: deal.tags,
    status: deal.status,
    createdAt: deal.createdAt as { seconds: number; nanoseconds: number },
    updatedAt: deal.updatedAt as { seconds: number; nanoseconds: number },
  };
}

function toDomain(id: string, data: DealDocument): Deal {
  const lineItems: DealLineItemProps[] = (data.lineItems ?? []).map((li) => ({
    id: li.id,
    productId: createCrmProductId(li.productId),
    productName: li.productName,
    farmName: li.farmName ?? null,
    farmHectares: li.farmHectares ?? null,
    quantity: li.quantity,
    quantityUnit: li.quantityUnit,
    unitPrice: li.unitPrice,
    unitCost: li.unitCost ?? null,
    discountPercent: li.discountPercent ?? 0,
    totalNet: li.totalNet,
    totalCost: li.totalCost ?? null,
    marginNet: li.marginNet ?? null,
    sortOrder: li.sortOrder ?? 0,
  }));

  const props: DealProps = {
    name: data.name,
    companyId: createCompanyId(data.companyId),
    contactId: createContactId(data.contactId),
    pipelineId: createPipelineId(data.pipelineId),
    stageId: createPipelineStageId(data.stageId),
    value: data.value ?? 0,
    currency: 'PLN',
    season: data.season,
    expectedCloseDate: data.expectedCloseDate as Timestamp | null,
    stageEnteredAt: (data.stageEnteredAt ?? data.createdAt) as Timestamp,
    lineItems,
    ownerId: createUserId(data.ownerId),
    lostReason: data.lostReason ?? null,
    notes: data.notes ?? null,
    tags: data.tags ?? [],
    status: (data.status ?? 'open') as DealStatus,
    createdAt: data.createdAt as Timestamp,
    updatedAt: data.updatedAt as Timestamp,
  };

  return Deal.reconstitute(createDealId(id), props);
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestoreDealRepository {
  constructor(private readonly db: Firestore) {}

  async findById(id: DealId): Promise<Deal | null> {
    const snap = await dealDoc(this.db, id as string).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as DealDocument);
  }

  async save(deal: Deal): Promise<void> {
    const ref = dealDoc(this.db, deal.id as string);
    await ref.set(toDocument(deal), { merge: true });
  }

  async delete(id: DealId): Promise<void> {
    await dealDoc(this.db, id as string).delete();
  }

  async listByStage(pipelineId: PipelineId, stageId: PipelineStageId): Promise<Deal[]> {
    const snap = await dealsCol(this.db)
      .where('pipelineId', '==', pipelineId as string)
      .where('stageId', '==', stageId as string)
      .where('status', '==', 'open')
      .orderBy('updatedAt', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as DealDocument));
  }

  async listByCompany(companyId: CompanyId): Promise<Deal[]> {
    const snap = await dealsCol(this.db)
      .where('companyId', '==', companyId as string)
      .orderBy('updatedAt', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as DealDocument));
  }

  async listByOwner(ownerId: UserId): Promise<Deal[]> {
    const snap = await dealsCol(this.db)
      .where('ownerId', '==', ownerId as string)
      .where('status', '==', 'open')
      .orderBy('updatedAt', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as DealDocument));
  }
}
