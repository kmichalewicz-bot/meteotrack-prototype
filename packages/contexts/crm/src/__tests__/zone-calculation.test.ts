import { describe, it, expect } from 'vitest';
import { computeZoneProductLine } from '../domain/entities/Quote';

describe('computeZoneProductLine', () => {
  it('computes isPerHa=true without discount', () => {
    const result = computeZoneProductLine({
      isPerHa: true,
      zoneAreaHa: 10,
      quantity: 1,
      unitPrice: 100,
      discountType: 'none',
      discountValue: 0,
      vatRate: 0.23,
    });

    expect(result.lineNet).toBe(1000);
    expect(result.lineVat).toBe(230);
    expect(result.lineGross).toBe(1230);
    expect(result.discountAmount).toBe(0);
  });

  it('computes isPerHa=false uses quantity', () => {
    const result = computeZoneProductLine({
      isPerHa: false,
      zoneAreaHa: 50,
      quantity: 5,
      unitPrice: 200,
      discountType: 'none',
      discountValue: 0,
      vatRate: 0.23,
    });

    expect(result.lineNet).toBe(1000);
    expect(result.lineVat).toBe(230);
    expect(result.lineGross).toBe(1230);
  });

  it('applies percentage discount', () => {
    const result = computeZoneProductLine({
      isPerHa: true,
      zoneAreaHa: 10,
      quantity: 1,
      unitPrice: 100,
      discountType: 'percentage',
      discountValue: 10,
      vatRate: 0.23,
    });

    expect(result.discountAmount).toBe(100);
    expect(result.lineNet).toBe(900);
    expect(result.lineVat).toBe(207);
    expect(result.lineGross).toBe(1107);
  });

  it('applies fixed discount', () => {
    const result = computeZoneProductLine({
      isPerHa: false,
      zoneAreaHa: 0,
      quantity: 5,
      unitPrice: 100,
      discountType: 'fixed',
      discountValue: 50,
      vatRate: 0.23,
    });

    expect(result.discountAmount).toBe(50);
    expect(result.lineNet).toBe(450);
    expect(result.lineVat).toBeCloseTo(103.5, 1);
    expect(result.lineGross).toBeCloseTo(553.5, 1);
  });

  it('handles zero VAT', () => {
    const result = computeZoneProductLine({
      isPerHa: true,
      zoneAreaHa: 4,
      quantity: 1,
      unitPrice: 50,
      discountType: 'none',
      discountValue: 0,
      vatRate: 0,
    });

    expect(result.lineNet).toBe(200);
    expect(result.lineVat).toBe(0);
    expect(result.lineGross).toBe(200);
  });
});
