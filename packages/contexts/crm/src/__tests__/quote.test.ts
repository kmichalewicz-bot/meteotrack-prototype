import { describe, it, expect } from 'vitest';
import { Quote } from '../domain/entities/Quote';
import type { QuoteLineItemProps } from '../domain/entities/Quote';
import {
  TEST_QUOTE_ID,
  TEST_DEAL_ID,
  TEST_COMPANY_ID,
  TEST_CONTACT_ID,
  TEST_OWNER_ID,
  TEST_PRODUCT_ID,
  makeQuoteLineItem,
  futureTimestamp,
} from './fixtures';
import { createQuoteId } from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createMinimalQuote(overrides?: Record<string, unknown>) {
  return Quote.create({
    id: TEST_QUOTE_ID,
    quoteNumber: 'Q-2025-001',
    dealId: TEST_DEAL_ID,
    companyId: TEST_COMPANY_ID,
    contactId: TEST_CONTACT_ID,
    ownerId: TEST_OWNER_ID,
    title: 'Oferta na monitoring satelitarny',
    season: '2025/2026',
    validUntil: futureTimestamp(30),
    paymentTerms: '14 dni',
    templateId: 'tpl-default',
    ...overrides,
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Quote', () => {
  // -----------------------------------------------------------------------
  // create()
  // -----------------------------------------------------------------------

  describe('create()', () => {
    it('sets defaults when created with minimal params', () => {
      const quote = createMinimalQuote();

      expect(quote.id).toBe(TEST_QUOTE_ID);
      expect(quote.quoteNumber).toBe('Q-2025-001');
      expect(quote.status).toBe('draft');
      expect(quote.version).toBe(1);
      expect(quote.sentAt).toBeNull();
      expect(quote.viewedAt).toBeNull();
      expect(quote.acceptedAt).toBeNull();
      expect(quote.rejectedAt).toBeNull();
      expect(quote.pdfUrl).toBeNull();
      expect(quote.shareToken).toBeNull();
    });

    it('computes subtotalNet, totalNet, vatAmount, totalGross from lineItems', () => {
      const item = makeQuoteLineItem() as QuoteLineItemProps;
      const quote = createMinimalQuote({ lineItems: [item] });

      expect(quote.subtotalNet).toBe(9000);
      expect(quote.totalNet).toBe(9000);
      expect(quote.vatAmount).toBe(2070);
      expect(quote.totalGross).toBe(11070);
    });

    it('applies a percentage discount correctly', () => {
      const item = makeQuoteLineItem() as QuoteLineItemProps;
      const quote = createMinimalQuote({
        lineItems: [item],
        discountType: 'percentage',
        discountValue: 10,
      });

      // subtotalNet = 9000, discount = 900, totalNet = 8100
      expect(quote.subtotalNet).toBe(9000);
      expect(quote.discountAmount).toBe(900);
      expect(quote.totalNet).toBe(8100);
      // totalGross = totalNet + vatAmount = 8100 + 2070 = 10170
      expect(quote.totalGross).toBe(10170);
    });

    it('applies a fixed discount correctly', () => {
      const item = makeQuoteLineItem() as QuoteLineItemProps;
      const quote = createMinimalQuote({
        lineItems: [item],
        discountType: 'fixed',
        discountValue: 500,
      });

      expect(quote.subtotalNet).toBe(9000);
      expect(quote.discountAmount).toBe(500);
      expect(quote.totalNet).toBe(8500);
      expect(quote.totalGross).toBe(8500 + 2070);
    });

    it('emits a crm.quote.created domain event', () => {
      const quote = createMinimalQuote();
      const events = quote.domainEvents;

      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        eventType: 'crm.quote.created',
        aggregateType: 'Quote',
        quoteId: TEST_QUOTE_ID,
        quoteNumber: 'Q-2025-001',
        dealId: TEST_DEAL_ID,
        companyId: TEST_COMPANY_ID,
      });
    });
  });

  // -----------------------------------------------------------------------
  // updateDetails()
  // -----------------------------------------------------------------------

  describe('updateDetails()', () => {
    it('changes title, season, and notes', () => {
      const quote = createMinimalQuote();

      quote.updateDetails({
        title: 'Nowa oferta',
        season: '2026/2027',
        notes: 'Uwagi dodatkowe',
      });

      expect(quote.title).toBe('Nowa oferta');
      expect(quote.season).toBe('2026/2027');
      expect(quote.notes).toBe('Uwagi dodatkowe');
    });
  });

  // -----------------------------------------------------------------------
  // addLineItem()
  // -----------------------------------------------------------------------

  describe('addLineItem()', () => {
    it('adds an item and recalculates totals', () => {
      const quote = createMinimalQuote();
      expect(quote.lineItems).toHaveLength(0);
      expect(quote.subtotalNet).toBe(0);

      const item = makeQuoteLineItem() as QuoteLineItemProps;
      quote.addLineItem(item);

      expect(quote.lineItems).toHaveLength(1);
      expect(quote.subtotalNet).toBe(9000);
      expect(quote.totalNet).toBe(9000);
      expect(quote.vatAmount).toBe(2070);
      expect(quote.totalGross).toBe(11070);
    });
  });

  // -----------------------------------------------------------------------
  // removeLineItem()
  // -----------------------------------------------------------------------

  describe('removeLineItem()', () => {
    it('removes by id and recalculates totals', () => {
      const item1 = makeQuoteLineItem({ id: 'qli-A' }) as QuoteLineItemProps;
      const item2 = makeQuoteLineItem({
        id: 'qli-B',
        totalNet: 5000,
        vatAmount: 1150,
        totalGross: 6150,
      }) as QuoteLineItemProps;
      const quote = createMinimalQuote({ lineItems: [item1, item2] });

      expect(quote.lineItems).toHaveLength(2);
      expect(quote.subtotalNet).toBe(14000);

      quote.removeLineItem('qli-A');

      expect(quote.lineItems).toHaveLength(1);
      expect(quote.subtotalNet).toBe(5000);
      expect(quote.totalNet).toBe(5000);
      expect(quote.vatAmount).toBe(1150);
      expect(quote.totalGross).toBe(6150);
    });
  });

  // -----------------------------------------------------------------------
  // Status transitions
  // -----------------------------------------------------------------------

  describe('markSent()', () => {
    it('sets status to sent, sentAt, pdfUrl, shareToken, and emits event', () => {
      const quote = createMinimalQuote();
      quote.clearDomainEvents();

      quote.markSent('https://storage/quote.pdf', 'tok-abc-123');

      expect(quote.status).toBe('sent');
      expect(quote.sentAt).not.toBeNull();
      expect(quote.pdfUrl).toBe('https://storage/quote.pdf');
      expect(quote.shareToken).toBe('tok-abc-123');

      const events = quote.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        eventType: 'crm.quote.sent',
        quoteId: TEST_QUOTE_ID,
        companyId: TEST_COMPANY_ID,
        contactId: TEST_CONTACT_ID,
      });
    });
  });

  describe('markViewed()', () => {
    it('sets status to viewed, viewedAt, and emits event', () => {
      const quote = createMinimalQuote();
      quote.clearDomainEvents();

      quote.markViewed();

      expect(quote.status).toBe('viewed');
      expect(quote.viewedAt).not.toBeNull();

      const events = quote.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        eventType: 'crm.quote.viewed',
        quoteId: TEST_QUOTE_ID,
      });
    });
  });

  describe('markAccepted()', () => {
    it('sets status to accepted, acceptedAt, and emits event', () => {
      const quote = createMinimalQuote();
      quote.clearDomainEvents();

      quote.markAccepted();

      expect(quote.status).toBe('accepted');
      expect(quote.acceptedAt).not.toBeNull();

      const events = quote.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        eventType: 'crm.quote.accepted',
        quoteId: TEST_QUOTE_ID,
        dealId: TEST_DEAL_ID,
      });
    });
  });

  describe('markRejected()', () => {
    it('sets status to rejected, rejectedAt, and emits event', () => {
      const quote = createMinimalQuote();
      quote.clearDomainEvents();

      quote.markRejected();

      expect(quote.status).toBe('rejected');
      expect(quote.rejectedAt).not.toBeNull();

      const events = quote.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        eventType: 'crm.quote.rejected',
        quoteId: TEST_QUOTE_ID,
      });
    });
  });

  describe('markExpired()', () => {
    it('sets status to expired', () => {
      const quote = createMinimalQuote();
      quote.clearDomainEvents();

      quote.markExpired();

      expect(quote.status).toBe('expired');
      expect(quote.domainEvents).toHaveLength(0);
    });
  });

  describe('markSuperseded()', () => {
    it('sets status to superseded', () => {
      const quote = createMinimalQuote();
      quote.clearDomainEvents();

      quote.markSuperseded();

      expect(quote.status).toBe('superseded');
      expect(quote.domainEvents).toHaveLength(0);
    });
  });

  // -----------------------------------------------------------------------
  // reconstitute()
  // -----------------------------------------------------------------------

  describe('reconstitute()', () => {
    it('restores entity from persisted props without emitting events', () => {
      const original = createMinimalQuote();
      const snapshot = {
        quoteNumber: original.quoteNumber,
        version: original.version,
        dealId: original.dealId,
        companyId: original.companyId,
        contactId: original.contactId,
        ownerId: original.ownerId,
        title: original.title,
        season: original.season,
        lineItems: original.lineItems,
        fieldScopes: original.fieldScopes,
        paymentSchedule: original.paymentSchedule,
        subtotalNet: original.subtotalNet,
        discountType: original.discountType,
        discountValue: original.discountValue,
        discountAmount: original.discountAmount,
        totalNet: original.totalNet,
        vatAmount: original.vatAmount,
        totalGross: original.totalGross,
        validUntil: original.validUntil,
        paymentTerms: original.paymentTerms,
        notes: original.notes,
        status: original.status,
        sentAt: original.sentAt,
        viewedAt: original.viewedAt,
        acceptedAt: original.acceptedAt,
        rejectedAt: original.rejectedAt,
        pdfUrl: original.pdfUrl,
        shareToken: original.shareToken,
        templateId: original.templateId,
        createdAt: original.createdAt,
        updatedAt: original.updatedAt,
      } as const;

      const id2 = createQuoteId('quote-reconstituted');
      const restored = Quote.reconstitute(id2, snapshot);

      expect(restored.id).toBe(id2);
      expect(restored.quoteNumber).toBe('Q-2025-001');
      expect(restored.status).toBe('draft');
      expect(restored.domainEvents).toHaveLength(0);
    });
  });
});
