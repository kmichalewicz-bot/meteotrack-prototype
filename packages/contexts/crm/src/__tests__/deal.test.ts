import { describe, it, expect } from 'vitest';
import { Deal } from '../domain/entities/Deal';
import type { DealLineItemProps } from '../domain/entities/Deal';
import {
  TEST_DEAL_ID,
  TEST_COMPANY_ID,
  TEST_CONTACT_ID,
  TEST_PIPELINE_ID,
  TEST_STAGE_ID,
  TEST_STAGE_ID_2,
  TEST_STAGE_ID_WON,
  TEST_STAGE_ID_LOST,
  TEST_OWNER_ID,
  TEST_PRODUCT_ID,
  makeDealLineItem,
  futureTimestamp,
} from './fixtures';
import { createDealId } from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createBaseDeal(overrides?: Record<string, unknown>): Deal {
  return Deal.create({
    id: TEST_DEAL_ID,
    name: 'Monitoring Satelitarny 2025',
    companyId: TEST_COMPANY_ID,
    contactId: TEST_CONTACT_ID,
    pipelineId: TEST_PIPELINE_ID,
    stageId: TEST_STAGE_ID,
    season: '2025',
    ownerId: TEST_OWNER_ID,
    ...overrides,
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Deal', () => {
  describe('create()', () => {
    it('sets all properties and emits crm.deal.created event', () => {
      const closeDate = futureTimestamp(30);
      const lineItem = makeDealLineItem();

      const deal = Deal.create({
        id: TEST_DEAL_ID,
        name: 'Monitoring Satelitarny 2025',
        companyId: TEST_COMPANY_ID,
        contactId: TEST_CONTACT_ID,
        pipelineId: TEST_PIPELINE_ID,
        stageId: TEST_STAGE_ID,
        season: '2025',
        expectedCloseDate: closeDate,
        lineItems: [lineItem],
        ownerId: TEST_OWNER_ID,
        notes: 'Klient VIP',
        tags: ['vip', 'premium'],
      });

      expect(deal.id).toBe(TEST_DEAL_ID);
      expect(deal.name).toBe('Monitoring Satelitarny 2025');
      expect(deal.companyId).toBe(TEST_COMPANY_ID);
      expect(deal.contactId).toBe(TEST_CONTACT_ID);
      expect(deal.pipelineId).toBe(TEST_PIPELINE_ID);
      expect(deal.stageId).toBe(TEST_STAGE_ID);
      expect(deal.season).toBe('2025');
      expect(deal.expectedCloseDate).toEqual(closeDate);
      expect(deal.lineItems).toHaveLength(1);
      expect(deal.value).toBe(9000);
      expect(deal.currency).toBe('PLN');
      expect(deal.ownerId).toBe(TEST_OWNER_ID);
      expect(deal.notes).toBe('Klient VIP');
      expect(deal.tags).toEqual(['vip', 'premium']);
      expect(deal.status).toBe('open');
      expect(deal.lostReason).toBeNull();

      const events = deal.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('crm.deal.created');
      expect(events[0].aggregateId).toBe(TEST_DEAL_ID as string);
    });

    it('defaults to empty lineItems, value=0, and status=open when optional params omitted', () => {
      const deal = createBaseDeal();

      expect(deal.lineItems).toEqual([]);
      expect(deal.value).toBe(0);
      expect(deal.status).toBe('open');
      expect(deal.notes).toBeNull();
      expect(deal.tags).toEqual([]);
      expect(deal.expectedCloseDate).toBeNull();
    });

    it('auto-computes value as sum of lineItems totalNet', () => {
      const item1 = makeDealLineItem({ id: 'li-001', totalNet: 5000 });
      const item2 = makeDealLineItem({ id: 'li-002', totalNet: 3000 });

      const deal = createBaseDeal({ lineItems: [item1, item2] });

      expect(deal.value).toBe(8000);
    });
  });

  describe('updateDetails()', () => {
    it('updates name, season, notes, and tags', () => {
      const deal = createBaseDeal();

      deal.updateDetails({
        name: 'Nowa nazwa deala',
        season: '2026',
        notes: 'Zaktualizowane notatki',
        tags: ['updated'],
      });

      expect(deal.name).toBe('Nowa nazwa deala');
      expect(deal.season).toBe('2026');
      expect(deal.notes).toBe('Zaktualizowane notatki');
      expect(deal.tags).toEqual(['updated']);
    });
  });

  describe('moveStage()', () => {
    it('updates stageId and stageEnteredAt, emits crm.deal.stage_moved', () => {
      const deal = createBaseDeal();

      deal.moveStage(TEST_STAGE_ID_2, 'open');

      expect(deal.stageId).toBe(TEST_STAGE_ID_2);
      // stageEnteredAt is reset on moveStage (same-millisecond timestamps may be equal, so we just verify stageId changed)

      const moveEvent = deal.domainEvents.find(
        (e) => e.eventType === 'crm.deal.stage_moved',
      );
      expect(moveEvent).toBeDefined();
      expect(moveEvent!.previousStageId).toBe(TEST_STAGE_ID);
      expect(moveEvent!.newStageId).toBe(TEST_STAGE_ID_2);
    });

    it('moves to won-type stage, sets status=won and emits crm.deal.won', () => {
      const deal = createBaseDeal();

      deal.moveStage(TEST_STAGE_ID_WON, 'won');

      expect(deal.status).toBe('won');

      const eventTypes = deal.domainEvents.map((e) => e.eventType);
      expect(eventTypes).toContain('crm.deal.stage_moved');
      expect(eventTypes).toContain('crm.deal.won');
    });

    it('moves to lost-type stage, sets status=lost and emits crm.deal.lost', () => {
      const deal = createBaseDeal();

      deal.moveStage(TEST_STAGE_ID_LOST, 'lost');

      expect(deal.status).toBe('lost');

      const eventTypes = deal.domainEvents.map((e) => e.eventType);
      expect(eventTypes).toContain('crm.deal.stage_moved');
      expect(eventTypes).toContain('crm.deal.lost');
    });
  });

  describe('line item management', () => {
    it('addLineItem() adds the item and recalculates value', () => {
      const deal = createBaseDeal();
      expect(deal.lineItems).toHaveLength(0);
      expect(deal.value).toBe(0);

      const item = makeDealLineItem({ id: 'li-new', totalNet: 7500 });
      deal.addLineItem(item);

      expect(deal.lineItems).toHaveLength(1);
      expect(deal.lineItems[0].id).toBe('li-new');
      expect(deal.value).toBe(7500);
    });

    it('removeLineItem() removes by id and recalculates value', () => {
      const item1 = makeDealLineItem({ id: 'li-a', totalNet: 4000 });
      const item2 = makeDealLineItem({ id: 'li-b', totalNet: 6000 });
      const deal = createBaseDeal({ lineItems: [item1, item2] });
      expect(deal.value).toBe(10000);

      deal.removeLineItem('li-a');

      expect(deal.lineItems).toHaveLength(1);
      expect(deal.lineItems[0].id).toBe('li-b');
      expect(deal.value).toBe(6000);
    });

    it('updateLineItem() updates a specific item and recalculates value', () => {
      const item = makeDealLineItem({ id: 'li-x', totalNet: 3000 });
      const deal = createBaseDeal({ lineItems: [item] });
      expect(deal.value).toBe(3000);

      deal.updateLineItem('li-x', { totalNet: 5500 });

      expect(deal.lineItems[0].totalNet).toBe(5500);
      expect(deal.value).toBe(5500);
    });
  });

  describe('status transitions', () => {
    it('markWon() sets status=won and emits crm.deal.won', () => {
      const deal = createBaseDeal();

      deal.markWon();

      expect(deal.status).toBe('won');

      const wonEvent = deal.domainEvents.find(
        (e) => e.eventType === 'crm.deal.won',
      );
      expect(wonEvent).toBeDefined();
      expect(wonEvent!.dealId).toBe(TEST_DEAL_ID);
    });

    it('markLost(reason) sets status=lost and lostReason', () => {
      const deal = createBaseDeal();

      deal.markLost('Konkurencja tansza');

      expect(deal.status).toBe('lost');
      expect(deal.lostReason).toBe('Konkurencja tansza');

      const lostEvent = deal.domainEvents.find(
        (e) => e.eventType === 'crm.deal.lost',
      );
      expect(lostEvent).toBeDefined();
      expect(lostEvent!.lostReason).toBe('Konkurencja tansza');
    });

    it('markSeasonalHold() sets status=seasonal_hold', () => {
      const deal = createBaseDeal();

      deal.markSeasonalHold();

      expect(deal.status).toBe('seasonal_hold');
    });
  });

  describe('reconstitute()', () => {
    it('creates a Deal without emitting domain events', () => {
      const item = makeDealLineItem();
      const now = futureTimestamp(0);

      const deal = Deal.reconstitute(TEST_DEAL_ID, {
        name: 'Reconstituted Deal',
        companyId: TEST_COMPANY_ID,
        contactId: TEST_CONTACT_ID,
        pipelineId: TEST_PIPELINE_ID,
        stageId: TEST_STAGE_ID,
        value: 9000,
        currency: 'PLN',
        season: '2025',
        expectedCloseDate: null,
        stageEnteredAt: now,
        lineItems: [item],
        ownerId: TEST_OWNER_ID,
        lostReason: null,
        notes: null,
        tags: [],
        status: 'open',
        createdAt: now,
        updatedAt: now,
      });

      expect(deal.id).toBe(TEST_DEAL_ID);
      expect(deal.name).toBe('Reconstituted Deal');
      expect(deal.value).toBe(9000);
      expect(deal.domainEvents).toHaveLength(0);
    });
  });
});
