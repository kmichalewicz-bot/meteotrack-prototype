'use client';

import { useOfferWizardStore } from '@/stores/offer-wizard-store';
import { computeZoneSubtotals, computeGrandTotal, fmtPLN } from '@/stores/offer-wizard-calculations';

export function CalculationSidebar() {
  const { zones, discountType, discountValue } = useOfferWizardStore();

  if (zones.length === 0) return null;

  const grand = computeGrandTotal(zones, discountType, discountValue);

  return (
    <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-5 space-y-4 sticky top-6">
      <h3 className="font-display text-sm font-semibold text-soil-900 uppercase tracking-wider">Kalkulacja</h3>

      {/* Per-zone breakdown */}
      <div className="space-y-2">
        {zones.map((zone) => {
          const sub = computeZoneSubtotals(zone);
          return (
            <div key={zone.zoneName} className="text-sm font-body">
              <div className="flex justify-between">
                <span className="text-soil-600 truncate mr-2">{zone.zoneName}</span>
                <span className="font-mono text-soil-700 whitespace-nowrap">{fmtPLN(sub.net)} PLN</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-soil-100 pt-3 space-y-1">
        <div className="flex justify-between text-sm font-body">
          <span className="text-soil-500">Suma netto</span>
          <span className="font-mono text-soil-700">{fmtPLN(grand.subtotalNet)} PLN</span>
        </div>
        {grand.discountAmount > 0 && (
          <div className="flex justify-between text-sm font-body">
            <span className="text-harvest-600">Rabat</span>
            <span className="font-mono text-harvest-600">-{fmtPLN(grand.discountAmount)} PLN</span>
          </div>
        )}
        <div className="flex justify-between text-sm font-body">
          <span className="text-soil-500">Netto po rabacie</span>
          <span className="font-mono text-soil-700">{fmtPLN(grand.net)} PLN</span>
        </div>
        <div className="flex justify-between text-sm font-body">
          <span className="text-soil-500">VAT</span>
          <span className="font-mono text-soil-700">{fmtPLN(grand.vat)} PLN</span>
        </div>
        <div className="flex justify-between text-sm font-body font-semibold border-t border-soil-200 pt-1">
          <span className="text-soil-800">Brutto</span>
          <span className="font-mono text-soil-900">{fmtPLN(grand.gross)} PLN</span>
        </div>
      </div>
    </div>
  );
}
