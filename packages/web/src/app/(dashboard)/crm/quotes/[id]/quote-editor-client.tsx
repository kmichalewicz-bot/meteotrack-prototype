'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useCrmQuote } from '@/hooks/use-crm';
import { callCrmSendQuote } from '@/lib/firebase-callable';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface QuoteLineItem {
  id: string; productName: string; description: string;
  farmName: string | null; quantity: number; quantityUnit: string;
  unitPriceNet: number; unitCost: number | null;
  discountPercent: number; discountAmount: number;
  totalNet: number; totalCost: number | null; marginNet: number | null;
  vatRate: number; vatAmount: number; totalGross: number;
  sortOrder: number;
}

interface Quote {
  id: string; quoteNumber: string; version: number;
  dealId: string; companyId: string; contactId: string;
  companyName: string; contactName: string; companyNip: string | null;
  ownerId: string; title: string; season: string;
  lineItems: QuoteLineItem[];
  subtotalNet: number; discountType: string; discountValue: number;
  discountAmount: number; totalNet: number; vatAmount: number; totalGross: number;
  validUntil: { seconds: number }; paymentTerms: string;
  notes: string | null; status: string;
  sentAt: { seconds: number } | null;
  createdAt: { seconds: number }; updatedAt: { seconds: number };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const STATUS_MAP: Record<string, { label: string; variant: 'success' | 'warning' | 'error' | 'info' | 'neutral' }> = {
  draft: { label: 'Szkic', variant: 'neutral' },
  sent: { label: 'Wyslana', variant: 'info' },
  viewed: { label: 'Obejrzana', variant: 'info' },
  accepted: { label: 'Zaakceptowana', variant: 'success' },
  rejected: { label: 'Odrzucona', variant: 'error' },
  expired: { label: 'Wygasla', variant: 'warning' },
  superseded: { label: 'Zastapiona', variant: 'neutral' },
};

function fmtPLN(v: number): string {
  return v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(ts: { seconds: number } | null | undefined): string {
  if (!ts) return '\u2014';
  return new Date(ts.seconds * 1000).toLocaleDateString('pl-PL');
}

function discountLabel(type: string, value: number): string {
  if (type === 'percentage') return `${value}%`;
  if (type === 'fixed') return `${fmtPLN(value)} PLN`;
  return '\u2014';
}

function InfoCell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-soil-500 font-body uppercase tracking-wider">{label}</p>
      <div className="text-sm text-soil-700 font-body mt-0.5">{children || '\u2014'}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton height="14px" width="120px" />
      <div className="flex items-center gap-3">
        <Skeleton height="28px" width="250px" />
        <Skeleton height="22px" width="80px" rounded />
      </div>
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton height="10px" width="50%" />
              <Skeleton height="16px" width="80%" />
            </div>
          ))}
        </div>
      </div>
      <Skeleton height="200px" />
      <Skeleton height="120px" width="320px" className="ml-auto" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Client Component
// ---------------------------------------------------------------------------

export function QuoteEditorClient({ id }: { id: string }) {
  const { data, loading, error, refetch } = useCrmQuote(id);
  const [sending, setSending] = useState(false);

  const quote = data.quote as Quote | null;

  async function handleSend() {
    if (!quote || sending) return;
    setSending(true);
    try {
      await callCrmSendQuote({ quoteId: id });
      refetch();
    } finally {
      setSending(false);
    }
  }

  if (loading) return <LoadingSkeleton />;

  if (error || !quote) {
    return (
      <div className="space-y-4">
        <Link href="/crm/deals" className="text-sm font-body text-field-700 hover:text-field-900">&larr; Transakcje</Link>
        <div className="bg-red-50 rounded-xl border border-red-200 p-6 text-center">
          <p className="font-body text-red-700">{error ?? 'Nie znaleziono oferty'}</p>
        </div>
      </div>
    );
  }

  const st = STATUS_MAP[quote.status] ?? STATUS_MAP.draft;
  const items = [...(quote.lineItems ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const totalMargin = items.reduce((s, li) => s + (li.marginNet ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link href={`/crm/deals/${quote.dealId}`} className="text-sm font-body text-field-700 hover:text-field-900">
          &larr; Wroc do transakcji
        </Link>
        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl font-bold text-soil-900">{quote.title}</h1>
            <Badge variant={st.variant}>{st.label}</Badge>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href={`/crm/quotes/${id}/preview`}
              className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50 transition-colors"
            >
              Podglad PDF
            </Link>
            {quote.status === 'draft' && (
              <button
                onClick={handleSend}
                disabled={sending}
                className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors disabled:opacity-50"
              >
                {sending ? 'Wysylanie...' : 'Wyslij oferte'}
              </button>
            )}
          </div>
        </div>
        <p className="font-mono text-sm text-soil-500 mt-1">{quote.quoteNumber} &middot; wersja {quote.version}</p>
      </div>

      {/* Company info */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Dane firmy</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <InfoCell label="Firma">{quote.companyName}</InfoCell>
          <InfoCell label="NIP">{quote.companyNip ? <span className="font-mono">{quote.companyNip}</span> : null}</InfoCell>
          <InfoCell label="Kontakt">{quote.contactName}</InfoCell>
          <InfoCell label="Sezon">{quote.season}</InfoCell>
          <InfoCell label="Data oferty">{fmtDate(quote.createdAt)}</InfoCell>
          <InfoCell label="Wazna do">{fmtDate(quote.validUntil)}</InfoCell>
          <InfoCell label="Warunki platnosci">{quote.paymentTerms}</InfoCell>
          {quote.sentAt && <InfoCell label="Wyslana">{fmtDate(quote.sentAt)}</InfoCell>}
        </div>
      </div>

      {/* Line items */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-soil-200">
          <h2 className="font-display text-lg font-semibold text-soil-800">Pozycje oferty</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-soil-50 border-b border-soil-200">
              <tr>
                <th className="px-3 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Lp.</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Produkt</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Gosp.</th>
                <th className="px-3 py-3 text-right text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Ilosc</th>
                <th className="px-3 py-3 text-right text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Cena netto</th>
                <th className="px-3 py-3 text-right text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Rabat %</th>
                <th className="px-3 py-3 text-right text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Wartosc netto</th>
                <th className="px-3 py-3 text-right text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">VAT</th>
                <th className="px-3 py-3 text-right text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Brutto</th>
                <th className="px-3 py-3 text-right text-xs font-semibold text-soil-400 font-body uppercase tracking-wider italic">Koszt</th>
                <th className="px-3 py-3 text-right text-xs font-semibold text-soil-400 font-body uppercase tracking-wider italic">Marza</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-soil-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center py-12 text-soil-400 font-body">Brak pozycji</td>
                </tr>
              ) : (
                items.map((li, idx) => (
                  <tr key={li.id} className="hover:bg-soil-50/50">
                    <td className="px-3 py-3 text-sm font-body text-soil-500">{idx + 1}</td>
                    <td className="px-3 py-3 text-sm font-body text-soil-800">
                      <div className="font-medium">{li.productName}</div>
                      {li.description && <div className="text-xs text-soil-500 mt-0.5 line-clamp-1">{li.description}</div>}
                    </td>
                    <td className="px-3 py-3 text-sm font-body text-soil-600">{li.farmName ?? '\u2014'}</td>
                    <td className="px-3 py-3 text-sm font-mono tabular-nums text-right text-soil-700">{li.quantity} {li.quantityUnit}</td>
                    <td className="px-3 py-3 text-sm font-mono tabular-nums text-right text-soil-700">{fmtPLN(li.unitPriceNet)}</td>
                    <td className="px-3 py-3 text-sm font-mono tabular-nums text-right text-soil-700">{li.discountPercent > 0 ? `${li.discountPercent}%` : '\u2014'}</td>
                    <td className="px-3 py-3 text-sm font-mono tabular-nums text-right text-soil-900 font-medium">{fmtPLN(li.totalNet)}</td>
                    <td className="px-3 py-3 text-sm font-mono tabular-nums text-right text-soil-600">{fmtPLN(li.vatAmount)}</td>
                    <td className="px-3 py-3 text-sm font-mono tabular-nums text-right text-soil-900 font-medium">{fmtPLN(li.totalGross)}</td>
                    <td className="px-3 py-3 text-xs font-mono tabular-nums text-right text-soil-400 italic">{li.totalCost != null ? fmtPLN(li.totalCost) : '\u2014'}</td>
                    <td className="px-3 py-3 text-xs font-mono tabular-nums text-right text-soil-400 italic">{li.marginNet != null ? fmtPLN(li.marginNet) : '\u2014'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Financial summary */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Podsumowanie</h2>
        <div className="max-w-sm ml-auto space-y-2">
          <div className="flex justify-between text-sm font-body">
            <span className="text-soil-500">Suma netto</span>
            <span className="font-mono tabular-nums text-soil-700">{fmtPLN(quote.subtotalNet)} PLN</span>
          </div>
          <div className="flex justify-between text-sm font-body">
            <span className="text-soil-500">Rabat ({discountLabel(quote.discountType, quote.discountValue)})</span>
            <span className="font-mono tabular-nums text-soil-700">-{fmtPLN(quote.discountAmount)} PLN</span>
          </div>
          <div className="flex justify-between text-sm font-body">
            <span className="text-soil-500">Netto po rabacie</span>
            <span className="font-mono tabular-nums text-soil-700">{fmtPLN(quote.totalNet)} PLN</span>
          </div>
          <div className="flex justify-between text-sm font-body">
            <span className="text-soil-500">VAT</span>
            <span className="font-mono tabular-nums text-soil-700">{fmtPLN(quote.vatAmount)} PLN</span>
          </div>
          <div className="border-t border-soil-200 pt-2 flex justify-between text-base font-body font-semibold">
            <span className="text-soil-800">Razem brutto</span>
            <span className="font-mono tabular-nums text-soil-900">{fmtPLN(quote.totalGross)} PLN</span>
          </div>
          <div className="border-t border-soil-100 pt-2 flex justify-between text-xs italic">
            <span className="text-soil-400">Marza netto (wewn.)</span>
            <span className="font-mono tabular-nums text-soil-400">{fmtPLN(totalMargin)} PLN</span>
          </div>
        </div>
      </div>

      {/* Notes */}
      {quote.notes && (
        <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
          <h2 className="font-display text-lg font-semibold text-soil-800 mb-2">Uwagi</h2>
          <p className="text-sm text-soil-600 font-body whitespace-pre-wrap">{quote.notes}</p>
        </div>
      )}
    </div>
  );
}
