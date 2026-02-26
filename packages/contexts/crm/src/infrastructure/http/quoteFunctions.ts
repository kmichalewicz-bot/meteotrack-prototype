import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';
import {
  createQuoteId,
  createDealId,
  createCompanyId,
  createContactId,
} from '@meteotrack/shared-kernel';
import type { Timestamp } from '@meteotrack/shared-kernel';
import { Quote } from '../../domain/entities/Quote';
import type { QuoteLineItemProps } from '../../domain/entities/Quote';
import { FirestoreQuoteRepository } from '../persistence/FirestoreQuoteRepository';
import { crmConfigDoc } from '../persistence/collections';
import { requireStaffPermission, getDb, mapCrmError } from './helpers';

// ---------------------------------------------------------------------------
// Serialization helpers
// ---------------------------------------------------------------------------

function serializeQuote(q: Quote) {
  return {
    id: q.id as string,
    quoteNumber: q.quoteNumber,
    version: q.version,
    dealId: q.dealId as string,
    companyId: q.companyId as string,
    contactId: q.contactId as string,
    ownerId: q.ownerId as string,
    title: q.title,
    season: q.season,
    lineItems: q.lineItems,
    subtotalNet: q.subtotalNet,
    discountType: q.discountType,
    discountValue: q.discountValue,
    discountAmount: q.discountAmount,
    totalNet: q.totalNet,
    vatAmount: q.vatAmount,
    totalGross: q.totalGross,
    validUntil: q.validUntil,
    paymentTerms: q.paymentTerms,
    notes: q.notes,
    status: q.status,
    sentAt: q.sentAt,
    viewedAt: q.viewedAt,
    acceptedAt: q.acceptedAt,
    rejectedAt: q.rejectedAt,
    pdfUrl: q.pdfUrl,
    shareToken: q.shareToken,
    templateId: q.templateId,
    createdAt: q.createdAt,
    updatedAt: q.updatedAt,
  };
}

/** Public view — strips internal cost/margin fields from line items */
function serializeQuotePublic(q: Quote) {
  return {
    id: q.id as string,
    quoteNumber: q.quoteNumber,
    version: q.version,
    companyId: q.companyId as string,
    contactId: q.contactId as string,
    title: q.title,
    season: q.season,
    lineItems: q.lineItems.map((li) => ({
      id: li.id,
      productName: li.productName,
      description: li.description,
      farmName: li.farmName,
      quantity: li.quantity,
      quantityUnit: li.quantityUnit,
      unitPriceNet: li.unitPriceNet,
      discountPercent: li.discountPercent,
      discountAmount: li.discountAmount,
      totalNet: li.totalNet,
      vatRate: li.vatRate,
      vatAmount: li.vatAmount,
      totalGross: li.totalGross,
      sortOrder: li.sortOrder,
      // unitCost, totalCost, marginNet intentionally excluded
    })),
    subtotalNet: q.subtotalNet,
    discountType: q.discountType,
    discountValue: q.discountValue,
    discountAmount: q.discountAmount,
    totalNet: q.totalNet,
    vatAmount: q.vatAmount,
    totalGross: q.totalGross,
    validUntil: q.validUntil,
    paymentTerms: q.paymentTerms,
    notes: q.notes,
    status: q.status,
  };
}

// ---------------------------------------------------------------------------
// crmCreateQuote
// ---------------------------------------------------------------------------

export const crmCreateQuote = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const { userId: staffId } = requireStaffPermission(request, 'crm.quote.write');
      const db = getDb();

      const data = request.data as {
        dealId: string;
        companyId: string;
        contactId: string;
        title: string;
        season: string;
        validUntil: Timestamp;
        paymentTerms: string;
        templateId: string;
        lineItems?: QuoteLineItemProps[];
        discountType?: 'percentage' | 'fixed' | 'none';
        discountValue?: number;
        notes?: string | null;
      };

      // Generate quote number with atomic counter
      const configRef = crmConfigDoc(db);
      const year = new Date().getFullYear();

      let quoteNumber: string;
      await db.runTransaction(async (tx) => {
        const configSnap = await tx.get(configRef);
        const currentCounter = configSnap.exists
          ? (configSnap.data()?.quoteCounter ?? 0) as number
          : 0;
        const nextCounter = currentCounter + 1;
        tx.set(configRef, { quoteCounter: nextCounter, lastQuoteYear: year }, { merge: true });
        quoteNumber = `Q-${year}-${nextCounter.toString().padStart(5, '0')}`;
      });

      const quoteId = createQuoteId(crypto.randomUUID());

      const quote = Quote.create({
        id: quoteId,
        quoteNumber: quoteNumber!,
        dealId: createDealId(data.dealId),
        companyId: createCompanyId(data.companyId),
        contactId: createContactId(data.contactId),
        ownerId: staffId,
        title: data.title,
        season: data.season,
        validUntil: data.validUntil,
        paymentTerms: data.paymentTerms,
        templateId: data.templateId,
        lineItems: data.lineItems,
        discountType: data.discountType,
        discountValue: data.discountValue,
        notes: data.notes,
      });

      const repo = new FirestoreQuoteRepository(db);
      await repo.save(quote);

      return { quoteId: quoteId as string, quoteNumber: quoteNumber! };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmUpdateQuote
// ---------------------------------------------------------------------------

export const crmUpdateQuote = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.quote.write');
      const db = getDb();

      const data = request.data as {
        quoteId: string;
        title?: string;
        season?: string;
        validUntil?: Timestamp;
        paymentTerms?: string;
        notes?: string | null;
        templateId?: string;
        lineItems?: QuoteLineItemProps[];
        discountType?: 'percentage' | 'fixed' | 'none';
        discountValue?: number;
      };

      const repo = new FirestoreQuoteRepository(db);
      const quote = await repo.findById(createQuoteId(data.quoteId));
      if (!quote) {
        throw new HttpsError('not-found', 'Quote not found');
      }

      if (quote.status !== 'draft') {
        throw new HttpsError('failed-precondition', 'Only draft quotes can be edited');
      }

      quote.updateDetails({
        title: data.title,
        season: data.season,
        validUntil: data.validUntil,
        paymentTerms: data.paymentTerms,
        notes: data.notes,
        templateId: data.templateId,
      });

      // Replace line items if provided
      if (data.lineItems) {
        for (const existing of quote.lineItems) {
          quote.removeLineItem(existing.id);
        }
        for (const item of data.lineItems) {
          quote.addLineItem(item);
        }
      }

      quote.recalculate();
      await repo.save(quote);

      return { success: true };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmSendQuote
// ---------------------------------------------------------------------------

export const crmSendQuote = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.quote.send');
      const db = getDb();

      const data = request.data as { quoteId: string };

      const repo = new FirestoreQuoteRepository(db);
      const quote = await repo.findById(createQuoteId(data.quoteId));
      if (!quote) {
        throw new HttpsError('not-found', 'Quote not found');
      }

      // PDF gen deferred to Phase 3 — mark as pending
      const shareToken = crypto.randomUUID();
      quote.markSent('pending', shareToken);

      await repo.save(quote);

      return {
        success: true,
        shareToken,
        shareUrl: `/quote/${shareToken}`,
      };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmListQuotes
// ---------------------------------------------------------------------------

export const crmListQuotes = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.quote.read');
      const db = getDb();

      const data = request.data as { dealId: string };

      const repo = new FirestoreQuoteRepository(db);
      const quotes = await repo.listByDeal(createDealId(data.dealId));

      return {
        quotes: quotes.map(serializeQuote),
      };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmGetQuote
// ---------------------------------------------------------------------------

export const crmGetQuote = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.quote.read');
      const db = getDb();

      const data = request.data as { quoteId: string };

      const repo = new FirestoreQuoteRepository(db);
      const quote = await repo.findById(createQuoteId(data.quoteId));
      if (!quote) {
        throw new HttpsError('not-found', 'Quote not found');
      }

      return serializeQuote(quote);
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmGetQuoteByToken — PUBLIC (no auth required)
// ---------------------------------------------------------------------------

export const crmGetQuoteByToken = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      // NO requireStaffCrm — this is a public endpoint
      const db = getDb();

      const data = request.data as { token: string };
      if (!data.token) {
        throw new HttpsError('invalid-argument', 'Token is required');
      }

      const repo = new FirestoreQuoteRepository(db);
      const quote = await repo.findByToken(data.token);
      if (!quote) {
        throw new HttpsError('not-found', 'Quote not found');
      }

      // Mark as viewed if first view
      if (quote.status === 'sent') {
        quote.markViewed();
        await repo.save(quote);
      }

      // Return public view (no cost/margin data)
      return serializeQuotePublic(quote);
    } catch (err) {
      mapCrmError(err);
    }
  },
);
