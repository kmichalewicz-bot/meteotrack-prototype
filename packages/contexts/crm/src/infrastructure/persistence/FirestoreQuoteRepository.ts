import type { Firestore } from 'firebase-admin/firestore';
import type { QuoteId, DealId, Timestamp } from '@meteotrack/shared-kernel';
import {
  createQuoteId,
  createDealId,
  createCompanyId,
  createContactId,
  createUserId,
  createCrmProductId,
} from '@meteotrack/shared-kernel';
import { Quote } from '../../domain/entities/Quote';
import type {
  QuoteProps,
  QuoteStatus,
  QuoteLineItemProps,
  QuoteFieldScopeProps,
  QuoteZoneItemProps,
  QuoteZoneProductProps,
  PaymentInstallmentProps,
} from '../../domain/entities/Quote';
import { quotesCol, quoteDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore document shape
// ---------------------------------------------------------------------------

interface QuoteLineItemData {
  id: string;
  productId: string;
  productName: string;
  description: string;
  farmName: string | null;
  quantity: number;
  quantityUnit: string;
  unitPriceNet: number;
  unitCost: number | null;
  discountPercent: number;
  discountAmount: number;
  totalNet: number;
  totalCost: number | null;
  marginNet: number | null;
  vatRate: number;
  vatAmount: number;
  totalGross: number;
  sortOrder: number;
}

interface QuoteFieldScopeData {
  fieldId: string | null;
  fieldName: string;
  areaHa: number;
  zones: Array<{
    zoneId: string | null;
    zoneName: string;
    zoneAreaHa: number;
    zoneIndex: number;
    soilType: string | null;
    products: Array<{
      productId: string;
      productName: string;
      serviceType: string | null;
      quantity: number;
      unit: string;
      unitPrice: number;
      isPerHa?: boolean;
      discountType?: string;
      discountValue?: number;
      discountPercent: number;
      discountAmount?: number;
      vatRate: number;
      lineNet: number;
      lineVat: number;
      lineGross: number;
    }>;
  }>;
  subtotalNet: number;
  subtotalVat: number;
  subtotalGross: number;
}

interface PaymentInstallmentData {
  name: string;
  dueDate: { seconds: number; nanoseconds: number };
  amount: number;
  sortOrder: number;
}

interface QuoteDocument {
  quoteNumber: string;
  version: number;
  dealId: string;
  companyId: string;
  contactId: string;
  ownerId: string;
  title: string;
  season: string;
  lineItems: QuoteLineItemData[];
  fieldScopes?: QuoteFieldScopeData[];
  paymentSchedule?: PaymentInstallmentData[];
  subtotalNet: number;
  discountType: string;
  discountValue: number;
  discountAmount: number;
  totalNet: number;
  vatAmount: number;
  totalGross: number;
  validUntil: { seconds: number; nanoseconds: number };
  paymentTerms: string;
  notes: string | null;
  status: string;
  sentAt: { seconds: number; nanoseconds: number } | null;
  viewedAt: { seconds: number; nanoseconds: number } | null;
  acceptedAt: { seconds: number; nanoseconds: number } | null;
  rejectedAt: { seconds: number; nanoseconds: number } | null;
  pdfUrl: string | null;
  shareToken: string | null;
  templateId: string;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
}

// ---------------------------------------------------------------------------
// Mapping helpers
// ---------------------------------------------------------------------------

function toDocument(quote: Quote): QuoteDocument {
  return {
    quoteNumber: quote.quoteNumber,
    version: quote.version,
    dealId: quote.dealId as string,
    companyId: quote.companyId as string,
    contactId: quote.contactId as string,
    ownerId: quote.ownerId as string,
    title: quote.title,
    season: quote.season,
    lineItems: quote.lineItems.map((li) => ({
      id: li.id,
      productId: li.productId as string,
      productName: li.productName,
      description: li.description,
      farmName: li.farmName,
      quantity: li.quantity,
      quantityUnit: li.quantityUnit,
      unitPriceNet: li.unitPriceNet,
      unitCost: li.unitCost,
      discountPercent: li.discountPercent,
      discountAmount: li.discountAmount,
      totalNet: li.totalNet,
      totalCost: li.totalCost,
      marginNet: li.marginNet,
      vatRate: li.vatRate,
      vatAmount: li.vatAmount,
      totalGross: li.totalGross,
      sortOrder: li.sortOrder,
    })),
    fieldScopes: quote.fieldScopes.map((fs) => ({
      fieldId: fs.fieldId,
      fieldName: fs.fieldName,
      areaHa: fs.areaHa,
      zones: fs.zones.map((z) => ({
        zoneId: z.zoneId,
        zoneName: z.zoneName,
        zoneAreaHa: z.zoneAreaHa,
        zoneIndex: z.zoneIndex,
        soilType: z.soilType,
        products: z.products.map((p) => ({
          productId: p.productId as string,
          productName: p.productName,
          serviceType: p.serviceType,
          quantity: p.quantity,
          unit: p.unit,
          unitPrice: p.unitPrice,
          isPerHa: p.isPerHa,
          discountType: p.discountType,
          discountValue: p.discountValue,
          discountPercent: p.discountPercent,
          discountAmount: p.discountAmount,
          vatRate: p.vatRate,
          lineNet: p.lineNet,
          lineVat: p.lineVat,
          lineGross: p.lineGross,
        })),
      })),
      subtotalNet: fs.subtotalNet,
      subtotalVat: fs.subtotalVat,
      subtotalGross: fs.subtotalGross,
    })),
    paymentSchedule: quote.paymentSchedule.map((ps) => ({
      name: ps.name,
      dueDate: ps.dueDate as { seconds: number; nanoseconds: number },
      amount: ps.amount,
      sortOrder: ps.sortOrder,
    })),
    subtotalNet: quote.subtotalNet,
    discountType: quote.discountType,
    discountValue: quote.discountValue,
    discountAmount: quote.discountAmount,
    totalNet: quote.totalNet,
    vatAmount: quote.vatAmount,
    totalGross: quote.totalGross,
    validUntil: quote.validUntil as { seconds: number; nanoseconds: number },
    paymentTerms: quote.paymentTerms,
    notes: quote.notes,
    status: quote.status,
    sentAt: quote.sentAt as { seconds: number; nanoseconds: number } | null,
    viewedAt: quote.viewedAt as { seconds: number; nanoseconds: number } | null,
    acceptedAt: quote.acceptedAt as { seconds: number; nanoseconds: number } | null,
    rejectedAt: quote.rejectedAt as { seconds: number; nanoseconds: number } | null,
    pdfUrl: quote.pdfUrl,
    shareToken: quote.shareToken,
    templateId: quote.templateId,
    createdAt: quote.createdAt as { seconds: number; nanoseconds: number },
    updatedAt: quote.updatedAt as { seconds: number; nanoseconds: number },
  };
}

function toDomain(id: string, data: QuoteDocument): Quote {
  const lineItems: QuoteLineItemProps[] = (data.lineItems ?? []).map((li) => ({
    id: li.id,
    productId: createCrmProductId(li.productId),
    productName: li.productName,
    description: li.description ?? '',
    farmName: li.farmName ?? null,
    quantity: li.quantity,
    quantityUnit: li.quantityUnit,
    unitPriceNet: li.unitPriceNet,
    unitCost: li.unitCost ?? null,
    discountPercent: li.discountPercent ?? 0,
    discountAmount: li.discountAmount ?? 0,
    totalNet: li.totalNet,
    totalCost: li.totalCost ?? null,
    marginNet: li.marginNet ?? null,
    vatRate: li.vatRate ?? 0.23,
    vatAmount: li.vatAmount ?? 0,
    totalGross: li.totalGross ?? 0,
    sortOrder: li.sortOrder ?? 0,
  }));

  const fieldScopes: QuoteFieldScopeProps[] = (data.fieldScopes ?? []).map((fs) => ({
    fieldId: fs.fieldId ?? null,
    fieldName: fs.fieldName,
    areaHa: fs.areaHa,
    zones: (fs.zones ?? []).map((z) => ({
      zoneId: z.zoneId ?? null,
      zoneName: z.zoneName,
      zoneAreaHa: z.zoneAreaHa,
      zoneIndex: z.zoneIndex ?? 0,
      soilType: z.soilType ?? null,
      products: (z.products ?? []).map((p) => ({
        productId: createCrmProductId(p.productId),
        productName: p.productName,
        serviceType: p.serviceType ?? null,
        quantity: p.quantity,
        unit: p.unit,
        unitPrice: p.unitPrice,
        isPerHa: p.isPerHa ?? false,
        discountType: (p.discountType ?? 'none') as 'percentage' | 'fixed' | 'none',
        discountValue: p.discountValue ?? 0,
        discountPercent: p.discountPercent ?? 0,
        discountAmount: p.discountAmount ?? 0,
        vatRate: p.vatRate ?? 0.23,
        lineNet: p.lineNet,
        lineVat: p.lineVat,
        lineGross: p.lineGross,
      })),
    })),
    subtotalNet: fs.subtotalNet ?? 0,
    subtotalVat: fs.subtotalVat ?? 0,
    subtotalGross: fs.subtotalGross ?? 0,
  }));

  const paymentSchedule: PaymentInstallmentProps[] = (data.paymentSchedule ?? []).map((ps) => ({
    name: ps.name,
    dueDate: ps.dueDate as Timestamp,
    amount: ps.amount,
    sortOrder: ps.sortOrder ?? 0,
  }));

  const props: QuoteProps = {
    quoteNumber: data.quoteNumber,
    version: data.version ?? 1,
    dealId: createDealId(data.dealId),
    companyId: createCompanyId(data.companyId),
    contactId: createContactId(data.contactId),
    ownerId: createUserId(data.ownerId),
    title: data.title,
    season: data.season ?? '',
    lineItems,
    fieldScopes,
    paymentSchedule,
    subtotalNet: data.subtotalNet ?? 0,
    discountType: (data.discountType ?? 'none') as 'percentage' | 'fixed' | 'none',
    discountValue: data.discountValue ?? 0,
    discountAmount: data.discountAmount ?? 0,
    totalNet: data.totalNet ?? 0,
    vatAmount: data.vatAmount ?? 0,
    totalGross: data.totalGross ?? 0,
    validUntil: data.validUntil as Timestamp,
    paymentTerms: data.paymentTerms ?? '',
    notes: data.notes ?? null,
    status: (data.status ?? 'draft') as QuoteStatus,
    sentAt: data.sentAt as Timestamp | null,
    viewedAt: data.viewedAt as Timestamp | null,
    acceptedAt: data.acceptedAt as Timestamp | null,
    rejectedAt: data.rejectedAt as Timestamp | null,
    pdfUrl: data.pdfUrl ?? null,
    shareToken: data.shareToken ?? null,
    templateId: data.templateId ?? '',
    createdAt: data.createdAt as Timestamp,
    updatedAt: data.updatedAt as Timestamp,
  };

  return Quote.reconstitute(createQuoteId(id), props);
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestoreQuoteRepository {
  constructor(private readonly db: Firestore) {}

  async findById(id: QuoteId): Promise<Quote | null> {
    const snap = await quoteDoc(this.db, id as string).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as QuoteDocument);
  }

  async save(quote: Quote): Promise<void> {
    const ref = quoteDoc(this.db, quote.id as string);
    await ref.set(toDocument(quote), { merge: true });
  }

  async delete(id: QuoteId): Promise<void> {
    await quoteDoc(this.db, id as string).delete();
  }

  async listByDeal(dealId: DealId): Promise<Quote[]> {
    const snap = await quotesCol(this.db)
      .where('dealId', '==', dealId as string)
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as QuoteDocument));
  }

  async findByToken(shareToken: string): Promise<Quote | null> {
    const snap = await quotesCol(this.db)
      .where('shareToken', '==', shareToken)
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return toDomain(doc.id, doc.data() as QuoteDocument);
  }

  async listAll(): Promise<Quote[]> {
    const snap = await quotesCol(this.db).get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as QuoteDocument));
  }
}
