/**
 * Default crop selling prices (PLN/tonne).
 * Source: JSX calculator (market prices, Feb 2026).
 */

export const CROP_PRICES: Record<string, number> = {
  wh_w: 680,
  wh_s: 680,
  trit: 619,
  rye: 550,
  ba_w: 649,
  ba_sf: 649,
  ba_sm: 649,
  oat: 502,
  rape: 1900,
  co_g: 750,
  sb: 180,
  po_l: 800,
  pea: 1200,
  faba: 1100,
  lup: 1300,
};

/** Get default crop price. Returns 0 if unknown. */
export function getCropPrice(cropId: string): number {
  return CROP_PRICES[cropId] ?? 0;
}
