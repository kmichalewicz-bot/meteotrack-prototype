import { describe, it, expect } from 'vitest';
import {
  computeProductLine,
  computeZoneSubtotals,
  applyOfferDiscount,
  computeGrandTotal,
  fmtPLN,
} from '../stores/offer-wizard-calculations';
import type { ZoneDraft, ZoneProductDraft } from '../stores/offer-wizard-store';

function makeProduct(overrides: Partial<ZoneProductDraft> = {}): ZoneProductDraft {
  return {
    key: 'p1',
    productId: 'prod-1',
    productName: 'Test Product',
    serviceType: null,
    isPerHa: false,
    quantity: 1,
    unit: 'szt',
    unitPrice: 100,
    discountPercent: 0,
    vatRate: 23,
    ...overrides,
  };
}

function makeZone(products: ZoneProductDraft[], area = 10): ZoneDraft {
  return {
    zoneId: null,
    zoneName: 'Zone A',
    zoneAreaHa: area,
    products,
  };
}

describe('computeProductLine', () => {
  it('computes line for quantity-based product', () => {
    const p = makeProduct({ quantity: 5, unitPrice: 100 });
    const result = computeProductLine(p, 10);

    expect(result.lineNet).toBe(500);
    expect(result.lineVat).toBe(115);
    expect(result.lineGross).toBe(615);
    expect(result.discountAmount).toBe(0);
  });

  it('computes line for per-ha product', () => {
    const p = makeProduct({ isPerHa: true, unitPrice: 50 });
    const result = computeProductLine(p, 10);

    expect(result.lineNet).toBe(500);
    expect(result.lineVat).toBe(115);
    expect(result.lineGross).toBe(615);
  });

  it('applies discount percent', () => {
    const p = makeProduct({ quantity: 10, unitPrice: 100, discountPercent: 10 });
    const result = computeProductLine(p, 0);

    expect(result.discountAmount).toBe(100);
    expect(result.lineNet).toBe(900);
  });
});

describe('computeZoneSubtotals', () => {
  it('sums products in a zone', () => {
    const products = [
      makeProduct({ key: 'p1', quantity: 2, unitPrice: 100, vatRate: 23 }),
      makeProduct({ key: 'p2', quantity: 3, unitPrice: 200, vatRate: 8 }),
    ];
    const zone = makeZone(products);
    const result = computeZoneSubtotals(zone);

    expect(result.net).toBe(200 + 600);
    expect(result.vat).toBeCloseTo(46 + 48, 1);
    expect(result.gross).toBeCloseTo(result.net + result.vat, 1);
  });

  it('returns zeros for empty zone', () => {
    const zone = makeZone([]);
    const result = computeZoneSubtotals(zone);

    expect(result.net).toBe(0);
    expect(result.vat).toBe(0);
    expect(result.gross).toBe(0);
  });
});

describe('applyOfferDiscount', () => {
  it('applies percentage discount', () => {
    const result = applyOfferDiscount(1000, 'percentage', 15);

    expect(result.discountAmount).toBe(150);
    expect(result.netAfterDiscount).toBe(850);
  });

  it('applies fixed discount', () => {
    const result = applyOfferDiscount(1000, 'fixed', 200);

    expect(result.discountAmount).toBe(200);
    expect(result.netAfterDiscount).toBe(800);
  });

  it('no discount when type is none', () => {
    const result = applyOfferDiscount(1000, 'none', 50);

    expect(result.discountAmount).toBe(0);
    expect(result.netAfterDiscount).toBe(1000);
  });
});

describe('computeGrandTotal', () => {
  it('computes grand total across zones with discount', () => {
    const zones: ZoneDraft[] = [
      makeZone([makeProduct({ quantity: 10, unitPrice: 100 })], 5),
      makeZone([makeProduct({ key: 'p2', quantity: 5, unitPrice: 200, isPerHa: true })], 4),
    ];
    // Zone 1: quantity-based: 10 * 100 = 1000 net
    // Zone 2: per-ha: 4 * 200 = 800 net
    // subtotalNet = 1800
    const result = computeGrandTotal(zones, 'percentage', 10);

    expect(result.subtotalNet).toBe(1000 + 800);
    expect(result.discountAmount).toBe(180);
    expect(result.net).toBe(1620);
    expect(result.gross).toBe(result.net + result.vat);
  });
});

describe('fmtPLN', () => {
  it('formats with 2 decimal places', () => {
    const result = fmtPLN(1234.5);
    expect(result).toContain('1');
    expect(result).toContain('234');
    expect(result).toContain('50');
  });
});
