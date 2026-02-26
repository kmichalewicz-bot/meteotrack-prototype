import type { ZoneDraft, ZoneProductDraft } from './offer-wizard-store';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Subtotals {
  net: number;
  vat: number;
  gross: number;
}

export interface GrandTotal extends Subtotals {
  subtotalNet: number;
  discountAmount: number;
}

// ---------------------------------------------------------------------------
// Per-product line computation
// ---------------------------------------------------------------------------

export function computeProductLine(
  product: ZoneProductDraft,
  zoneAreaHa: number,
): { lineNet: number; lineVat: number; lineGross: number; discountAmount: number } {
  const rawNet = product.isPerHa
    ? zoneAreaHa * product.unitPrice
    : product.quantity * product.unitPrice;

  const discountAmount = rawNet * (product.discountPercent / 100);
  const lineNet = rawNet - discountAmount;
  const lineVat = lineNet * (product.vatRate / 100);
  const lineGross = lineNet + lineVat;

  return { lineNet, lineVat, lineGross, discountAmount };
}

// ---------------------------------------------------------------------------
// Per-zone subtotals
// ---------------------------------------------------------------------------

export function computeZoneSubtotals(zone: ZoneDraft): Subtotals {
  let net = 0;
  let vat = 0;

  for (const product of zone.products) {
    const line = computeProductLine(product, zone.zoneAreaHa);
    net += line.lineNet;
    vat += line.lineVat;
  }

  return { net, vat, gross: net + vat };
}

// ---------------------------------------------------------------------------
// Offer-level discount
// ---------------------------------------------------------------------------

export function applyOfferDiscount(
  subtotalNet: number,
  discountType: 'percentage' | 'fixed' | 'none',
  discountValue: number,
): { discountAmount: number; netAfterDiscount: number } {
  let discountAmount = 0;
  if (discountType === 'percentage') {
    discountAmount = subtotalNet * (discountValue / 100);
  } else if (discountType === 'fixed') {
    discountAmount = discountValue;
  }
  return { discountAmount, netAfterDiscount: subtotalNet - discountAmount };
}

// ---------------------------------------------------------------------------
// Grand total across all zones
// ---------------------------------------------------------------------------

export function computeGrandTotal(
  zones: ZoneDraft[],
  discountType: 'percentage' | 'fixed' | 'none',
  discountValue: number,
): GrandTotal {
  let subtotalNet = 0;
  let totalVat = 0;

  for (const zone of zones) {
    const sub = computeZoneSubtotals(zone);
    subtotalNet += sub.net;
    totalVat += sub.vat;
  }

  const { discountAmount, netAfterDiscount } = applyOfferDiscount(
    subtotalNet,
    discountType,
    discountValue,
  );

  return {
    subtotalNet,
    discountAmount,
    net: netAfterDiscount,
    vat: totalVat,
    gross: netAfterDiscount + totalVat,
  };
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

export function fmtPLN(value: number): string {
  return value.toLocaleString('pl-PL', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
