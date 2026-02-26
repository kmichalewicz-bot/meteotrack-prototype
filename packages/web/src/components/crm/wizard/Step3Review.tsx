'use client';

import { useOfferWizardStore } from '@/stores/offer-wizard-store';
import { computeZoneSubtotals, computeGrandTotal, fmtPLN } from '@/stores/offer-wizard-calculations';
import { PaymentScheduleEditor } from './PaymentScheduleEditor';

interface Company { id: string; name: string }
interface Contact { id: string; firstName: string; lastName: string }

interface Step3ReviewProps {
  companies: Company[];
  contacts: Contact[];
  submitting: boolean;
  onBack: () => void;
  onSubmit: () => void;
}

export function Step3Review({ companies, contacts, submitting, onBack, onSubmit }: Step3ReviewProps) {
  const {
    companyId, contactId, title, season, validUntil, paymentTerms, notes,
    zones, discountType, discountValue,
    setDiscountType, setDiscountValue,
  } = useOfferWizardStore();

  const grand = computeGrandTotal(zones, discountType, discountValue);

  return (
    <div className="space-y-4">
      {/* Summary card */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-soil-900">Podsumowanie oferty</h2>

        <div className="grid grid-cols-2 gap-4 text-sm font-body">
          <div>
            <p className="text-xs text-soil-500 uppercase tracking-wider">Tytul</p>
            <p className="text-soil-800 font-medium">{title || '\u2014'}</p>
          </div>
          <div>
            <p className="text-xs text-soil-500 uppercase tracking-wider">Sezon</p>
            <p className="text-soil-800">{season}</p>
          </div>
          <div>
            <p className="text-xs text-soil-500 uppercase tracking-wider">Firma</p>
            <p className="text-soil-800">{companies.find((c) => c.id === companyId)?.name ?? '\u2014'}</p>
          </div>
          <div>
            <p className="text-xs text-soil-500 uppercase tracking-wider">Kontakt</p>
            <p className="text-soil-800">
              {(() => {
                const c = contacts.find((c) => c.id === contactId);
                return c ? `${c.firstName} ${c.lastName}` : '\u2014';
              })()}
            </p>
          </div>
          <div>
            <p className="text-xs text-soil-500 uppercase tracking-wider">Wazna do</p>
            <p className="text-soil-800">{validUntil || '\u2014'}</p>
          </div>
          <div>
            <p className="text-xs text-soil-500 uppercase tracking-wider">Warunki platnosci</p>
            <p className="text-soil-800">{paymentTerms}</p>
          </div>
          {notes && (
            <div className="col-span-2">
              <p className="text-xs text-soil-500 uppercase tracking-wider">Uwagi</p>
              <p className="text-soil-800">{notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Zone breakdown */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6 space-y-4">
        <h3 className="font-display text-base font-semibold text-soil-900">Strefy ({zones.length})</h3>
        {zones.map((zone) => {
          const sub = computeZoneSubtotals(zone);
          return (
            <div key={zone.zoneName} className="border border-soil-100 rounded-lg p-4">
              <div className="flex justify-between mb-2">
                <span className="text-sm font-body font-medium text-soil-800">{zone.zoneName} ({zone.zoneAreaHa} ha)</span>
                <span className="font-mono text-sm text-soil-700">{fmtPLN(sub.net)} PLN netto</span>
              </div>
              {zone.products.map((p, idx) => (
                <div key={p.key} className="flex justify-between text-sm font-body py-0.5">
                  <span className="text-soil-600">{idx + 1}. {p.productName}</span>
                  <span className="font-mono text-soil-700">
                    {p.isPerHa ? `${zone.zoneAreaHa} ha` : `${p.quantity} ${p.unit}`} &times; {fmtPLN(p.unitPrice)}
                    {p.discountPercent > 0 && ` (-${p.discountPercent}%)`}
                  </span>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Discount controls */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6 space-y-4">
        <h3 className="font-display text-base font-semibold text-soil-900">Rabat na calosc oferty</h3>
        <div className="flex items-end gap-3">
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Typ rabatu</label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed' | 'none')}
              className="px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500"
            >
              <option value="none">Brak</option>
              <option value="percentage">Procentowy</option>
              <option value="fixed">Kwotowy (PLN)</option>
            </select>
          </div>
          {discountType !== 'none' && (
            <div className="w-32">
              <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">
                {discountType === 'percentage' ? 'Procent' : 'Kwota PLN'}
              </label>
              <input
                type="number"
                min={0}
                step={discountType === 'percentage' ? 1 : 0.01}
                max={discountType === 'percentage' ? 100 : undefined}
                value={discountValue}
                onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-field-500"
              />
            </div>
          )}
        </div>
      </div>

      {/* Payment schedule */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <PaymentScheduleEditor totalGross={grand.gross} />
      </div>

      {/* Financial totals */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <div className="max-w-xs ml-auto space-y-1 text-sm font-body">
          <div className="flex justify-between">
            <span className="text-soil-500">Suma netto</span>
            <span className="font-mono text-soil-700">{fmtPLN(grand.subtotalNet)} PLN</span>
          </div>
          {grand.discountAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-harvest-600">Rabat</span>
              <span className="font-mono text-harvest-600">-{fmtPLN(grand.discountAmount)} PLN</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-soil-500">Netto po rabacie</span>
            <span className="font-mono text-soil-700">{fmtPLN(grand.net)} PLN</span>
          </div>
          <div className="flex justify-between">
            <span className="text-soil-500">VAT</span>
            <span className="font-mono text-soil-700">{fmtPLN(grand.vat)} PLN</span>
          </div>
          <div className="flex justify-between font-semibold border-t border-soil-200 pt-1">
            <span className="text-soil-800">Brutto</span>
            <span className="font-mono text-soil-900">{fmtPLN(grand.gross)} PLN</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-between pt-2">
        <button
          onClick={onBack}
          className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50 transition-colors"
        >
          Wstecz
        </button>
        <button
          onClick={onSubmit}
          disabled={submitting}
          className="px-6 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors disabled:opacity-50"
        >
          {submitting ? 'Tworzenie...' : 'Stworz oferte'}
        </button>
      </div>
    </div>
  );
}
