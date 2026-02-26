'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { useCrmQuote } from '@/hooks/use-crm';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import dynamic from 'next/dynamic';
import type { QuotePdfData } from '@/lib/pdf/QuotePdfDocument';

const ReactPdfDownload = dynamic(
  () => import('@/lib/pdf/ReactPdfDownloadButton').then((m) => m.ReactPdfDownloadButton),
  { ssr: false, loading: () => <span className="px-4 py-2 text-sm text-soil-400 font-body">Ladowanie...</span> },
);

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface QuoteLineItem {
  id: string; productName: string; description: string;
  farmName: string | null; quantity: number; quantityUnit: string;
  unitPriceNet: number; discountPercent: number; discountAmount: number;
  totalNet: number; vatRate: number; vatAmount: number; totalGross: number;
  sortOrder: number;
}

interface QuoteFieldScope {
  fieldId: string | null; fieldName: string; areaHa: number;
  zones: Array<{
    zoneId: string | null; zoneName: string; zoneAreaHa: number;
    products: Array<{
      productName: string; quantity: number; unit: string;
      unitPrice: number; discountPercent: number;
      lineNet: number; lineVat: number; lineGross: number;
    }>;
  }>;
  subtotalNet: number; subtotalVat: number; subtotalGross: number;
}

interface PaymentInstallment {
  name: string; dueDate: { seconds: number }; amount: number; sortOrder: number;
}

interface Quote {
  id: string; quoteNumber: string; version: number;
  dealId: string; companyName: string; contactName: string; companyNip: string | null;
  title: string; season: string;
  lineItems: QuoteLineItem[];
  fieldScopes?: QuoteFieldScope[];
  paymentSchedule?: PaymentInstallment[];
  subtotalNet: number; discountType: string; discountValue: number;
  discountAmount: number; totalNet: number; vatAmount: number; totalGross: number;
  validUntil: { seconds: number }; paymentTerms: string;
  notes: string | null; status: string;
  createdAt: { seconds: number };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fmtPLN(v: number): string {
  return v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(ts: { seconds: number } | null | undefined): string {
  if (!ts) return '\u2014';
  return new Date(ts.seconds * 1000).toLocaleDateString('pl-PL');
}

// ---------------------------------------------------------------------------
// PDF Generation
// ---------------------------------------------------------------------------

function generatePdf(quote: Quote) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pw = doc.internal.pageSize.getWidth();
  let y = 20;

  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text('Meteotrack Sp. z o.o.', 14, y);
  doc.text(`Oferta ${quote.quoteNumber} v${quote.version}`, pw - 14, y, { align: 'right' });
  y += 12;

  doc.setFontSize(18);
  doc.setTextColor(33);
  doc.text(quote.title, 14, y);
  y += 10;

  doc.setFontSize(10);
  doc.setTextColor(80);
  doc.text(`Klient: ${quote.companyName}`, 14, y);
  if (quote.companyNip) doc.text(`NIP: ${quote.companyNip}`, pw - 14, y, { align: 'right' });
  y += 5;
  doc.text(`Kontakt: ${quote.contactName}  |  Sezon: ${quote.season}`, 14, y);
  y += 5;
  doc.text(`Data: ${fmtDate(quote.createdAt)}  |  Wazna do: ${fmtDate(quote.validUntil)}`, 14, y);
  y += 10;

  const sorted = [...(quote.lineItems ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  if (sorted.length > 0) {
    doc.setFontSize(12);
    doc.setTextColor(33);
    doc.text('Pozycje oferty', 14, y);
    y += 2;
    autoTable(doc, {
      startY: y,
      head: [['Lp.', 'Produkt', 'Ilosc', 'Jedn.', 'Cena netto', 'Netto', 'VAT', 'Brutto']],
      body: sorted.map((li, i) => [
        i + 1, li.productName, li.quantity.toString(), li.quantityUnit,
        fmtPLN(li.unitPriceNet), fmtPLN(li.totalNet), fmtPLN(li.vatAmount), fmtPLN(li.totalGross),
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [76, 122, 68] },
      theme: 'striped',
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }

  if ((quote.fieldScopes ?? []).length > 0) {
    doc.setFontSize(12);
    doc.text('Zakres prac per pole', 14, y);
    y += 2;
    for (const fs of quote.fieldScopes!) {
      const rows: (string | number)[][] = [];
      for (const zone of fs.zones) {
        for (const p of zone.products) {
          rows.push([fs.fieldName, zone.zoneName, p.productName, p.quantity.toString(), p.unit, fmtPLN(p.lineNet), fmtPLN(p.lineGross)]);
        }
      }
      autoTable(doc, {
        startY: y,
        head: [['Pole', 'Strefa', 'Produkt', 'Ilosc', 'Jedn.', 'Netto', 'Brutto']],
        body: rows,
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [76, 122, 68] },
        theme: 'striped',
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
    }
    y += 4;
  }

  doc.setFontSize(10);
  doc.setTextColor(33);
  const tx = pw - 70;
  doc.text('Suma netto:', tx, y); doc.text(`${fmtPLN(quote.totalNet)} PLN`, pw - 14, y, { align: 'right' }); y += 5;
  doc.text('VAT:', tx, y); doc.text(`${fmtPLN(quote.vatAmount)} PLN`, pw - 14, y, { align: 'right' }); y += 5;
  doc.setFontSize(12); doc.setFont('helvetica', 'bold');
  doc.text('Razem brutto:', tx, y); doc.text(`${fmtPLN(quote.totalGross)} PLN`, pw - 14, y, { align: 'right' });
  doc.setFont('helvetica', 'normal'); y += 8;

  if ((quote.paymentSchedule ?? []).length > 0) {
    doc.setFontSize(12);
    doc.text('Harmonogram platnosci', 14, y);
    y += 2;
    autoTable(doc, {
      startY: y,
      head: [['Rata', 'Termin', 'Kwota']],
      body: [...quote.paymentSchedule!].sort((a, b) => a.sortOrder - b.sortOrder)
        .map((p) => [p.name, fmtDate(p.dueDate), `${fmtPLN(p.amount)} PLN`]),
      styles: { fontSize: 9, cellPadding: 2 },
      headStyles: { fillColor: [76, 122, 68] },
      theme: 'striped',
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }

  if (quote.notes) {
    doc.setFontSize(10); doc.setTextColor(80);
    doc.text('Uwagi:', 14, y); y += 5;
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(quote.notes, pw - 28);
    doc.text(lines, 14, y);
  }

  return doc;
}

// ---------------------------------------------------------------------------
// Client Component
// ---------------------------------------------------------------------------

export function QuotePreviewClient({ id }: { id: string }) {
  const { data, loading, error } = useCrmQuote(id);
  const quote = data.quote as Quote | null;

  const handleDownload = useCallback(() => {
    if (!quote) return;
    const doc = generatePdf(quote);
    doc.save(`${quote.quoteNumber}.pdf`);
  }, [quote]);

  const handlePrint = useCallback(() => {
    if (!quote) return;
    const doc = generatePdf(quote);
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    const w = window.open(url);
    if (w) { w.onload = () => { w.print(); URL.revokeObjectURL(url); }; }
  }, [quote]);

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Skeleton height="20px" width="140px" />
        <Skeleton height="600px" />
      </div>
    );
  }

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

  const items = [...(quote.lineItems ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="space-y-6">
      {/* Action bar */}
      <div className="flex items-center justify-between">
        <Link href={`/crm/quotes/${id}`} className="text-sm font-body text-field-700 hover:text-field-900">
          &larr; Powrot do edycji
        </Link>
        <div className="flex items-center gap-3">
          <button
            onClick={handlePrint}
            className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50 transition-colors"
          >
            Drukuj
          </button>
          <button
            onClick={handleDownload}
            className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors"
          >
            Pobierz PDF
          </button>
          {quote && <ReactPdfDownload quote={quote as QuotePdfData} />}
        </div>
      </div>

      {/* Paper */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-8 max-w-4xl mx-auto">
        {/* Logo & Header */}
        <div className="flex items-start justify-between mb-8 pb-6 border-b border-soil-200">
          <div>
            <div className="w-40 h-10 bg-soil-100 rounded flex items-center justify-center">
              <span className="text-sm text-soil-400 font-body">Logo Meteotrack</span>
            </div>
            <p className="text-xs text-soil-400 font-body mt-2">Meteotrack Sp. z o.o.</p>
          </div>
          <div className="text-right">
            <h2 className="font-display text-xl font-bold text-soil-900">OFERTA</h2>
            <div className="mt-2 space-y-1">
              <p className="text-xs text-soil-500 font-body">Numer: <span className="font-mono">{quote.quoteNumber}</span></p>
              <p className="text-xs text-soil-500 font-body">Data: {fmtDate(quote.createdAt)}</p>
              <p className="text-xs text-soil-500 font-body">Wazna do: {fmtDate(quote.validUntil)}</p>
            </div>
          </div>
        </div>

        {/* Sprzedawca / Nabywca */}
        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <p className="text-xs text-soil-500 font-body uppercase tracking-wider mb-2">Sprzedawca</p>
            <p className="text-sm text-soil-700 font-body font-medium">Meteotrack Sp. z o.o.</p>
            <p className="text-sm text-soil-500 font-body">ul. Przykladowa 1, 00-001 Warszawa</p>
            <p className="text-sm text-soil-500 font-body">NIP: 1234567890</p>
          </div>
          <div>
            <p className="text-xs text-soil-500 font-body uppercase tracking-wider mb-2">Nabywca</p>
            <p className="text-sm text-soil-700 font-body font-medium">{quote.companyName}</p>
            {quote.companyNip && (
              <p className="text-sm text-soil-500 font-body">NIP: <span className="font-mono">{quote.companyNip}</span></p>
            )}
            <p className="text-sm text-soil-500 font-body">Kontakt: {quote.contactName}</p>
          </div>
        </div>

        {/* Line items table */}
        <div className="mb-8">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b-2 border-soil-300">
                <th className="px-3 py-2 text-left text-xs font-semibold text-soil-600 font-body uppercase">Lp.</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-soil-600 font-body uppercase">Produkt</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-soil-600 font-body uppercase">Ilosc</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-soil-600 font-body uppercase">Jedn.</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-soil-600 font-body uppercase">Cena netto</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-soil-600 font-body uppercase">Rabat</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-soil-600 font-body uppercase">Netto</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-soil-600 font-body uppercase">VAT</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-soil-600 font-body uppercase">Brutto</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-soil-400 font-body">Brak pozycji</td>
                </tr>
              ) : (
                items.map((li, idx) => (
                  <tr key={li.id} className="border-b border-soil-100">
                    <td className="px-3 py-2 text-sm font-body text-soil-500">{idx + 1}</td>
                    <td className="px-3 py-2 text-sm font-body text-soil-800">
                      <div className="font-medium">{li.productName}</div>
                      {li.description && <div className="text-xs text-soil-500">{li.description}</div>}
                      {li.farmName && <div className="text-xs text-soil-400 italic">Gosp.: {li.farmName}</div>}
                    </td>
                    <td className="px-3 py-2 text-sm font-mono tabular-nums text-right text-soil-700">{li.quantity}</td>
                    <td className="px-3 py-2 text-sm font-body text-soil-600">{li.quantityUnit}</td>
                    <td className="px-3 py-2 text-sm font-mono tabular-nums text-right text-soil-700">{fmtPLN(li.unitPriceNet)}</td>
                    <td className="px-3 py-2 text-sm font-mono tabular-nums text-right text-soil-700">{li.discountPercent > 0 ? `${li.discountPercent}%` : '\u2014'}</td>
                    <td className="px-3 py-2 text-sm font-mono tabular-nums text-right text-soil-900 font-medium">{fmtPLN(li.totalNet)}</td>
                    <td className="px-3 py-2 text-sm font-mono tabular-nums text-right text-soil-600">{fmtPLN(li.vatAmount)}</td>
                    <td className="px-3 py-2 text-sm font-mono tabular-nums text-right text-soil-900 font-medium">{fmtPLN(li.totalGross)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Field scopes */}
        {(quote.fieldScopes ?? []).length > 0 && (
          <div className="mb-8">
            <p className="text-xs text-soil-500 font-body uppercase tracking-wider mb-3">Zakres prac per pole</p>
            {quote.fieldScopes!.map((fs, fi) => (
              <div key={fi} className="mb-4">
                <p className="text-sm font-body font-medium text-soil-700 mb-1">{fs.fieldName} ({fs.areaHa} ha)</p>
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-soil-200">
                      <th className="px-3 py-1.5 text-left text-xs font-semibold text-soil-600 font-body uppercase">Strefa</th>
                      <th className="px-3 py-1.5 text-left text-xs font-semibold text-soil-600 font-body uppercase">Produkt</th>
                      <th className="px-3 py-1.5 text-right text-xs font-semibold text-soil-600 font-body uppercase">Ilosc</th>
                      <th className="px-3 py-1.5 text-right text-xs font-semibold text-soil-600 font-body uppercase">Netto</th>
                      <th className="px-3 py-1.5 text-right text-xs font-semibold text-soil-600 font-body uppercase">Brutto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fs.zones.flatMap((z) =>
                      z.products.map((p, pi) => (
                        <tr key={`${z.zoneName}-${pi}`} className="border-b border-soil-50">
                          <td className="px-3 py-1.5 text-sm font-body text-soil-600">{z.zoneName}</td>
                          <td className="px-3 py-1.5 text-sm font-body text-soil-800">{p.productName}</td>
                          <td className="px-3 py-1.5 text-sm font-mono tabular-nums text-right text-soil-700">{p.quantity} {p.unit}</td>
                          <td className="px-3 py-1.5 text-sm font-mono tabular-nums text-right text-soil-800">{fmtPLN(p.lineNet)}</td>
                          <td className="px-3 py-1.5 text-sm font-mono tabular-nums text-right text-soil-800">{fmtPLN(p.lineGross)}</td>
                        </tr>
                      )),
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-soil-200">
                      <td colSpan={3} className="px-3 py-1.5 text-right text-xs font-semibold text-soil-700 font-body">Suma pola:</td>
                      <td className="px-3 py-1.5 text-sm font-mono tabular-nums text-right text-soil-900 font-medium">{fmtPLN(fs.subtotalNet)}</td>
                      <td className="px-3 py-1.5 text-sm font-mono tabular-nums text-right text-soil-900 font-medium">{fmtPLN(fs.subtotalGross)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ))}
          </div>
        )}

        {/* Financial summary */}
        <div className="flex justify-end mb-8">
          <div className="w-72 space-y-2">
            <div className="flex justify-between text-sm font-body">
              <span className="text-soil-500">Suma netto</span>
              <span className="font-mono tabular-nums text-soil-700">{fmtPLN(quote.subtotalNet)} PLN</span>
            </div>
            {quote.discountAmount > 0 && (
              <div className="flex justify-between text-sm font-body">
                <span className="text-soil-500">Rabat</span>
                <span className="font-mono tabular-nums text-soil-700">-{fmtPLN(quote.discountAmount)} PLN</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-body">
              <span className="text-soil-500">Netto po rabacie</span>
              <span className="font-mono tabular-nums text-soil-700">{fmtPLN(quote.totalNet)} PLN</span>
            </div>
            <div className="flex justify-between text-sm font-body">
              <span className="text-soil-500">VAT</span>
              <span className="font-mono tabular-nums text-soil-700">{fmtPLN(quote.vatAmount)} PLN</span>
            </div>
            <div className="border-t-2 border-soil-300 pt-2 flex justify-between text-base font-body font-bold">
              <span className="text-soil-800">RAZEM BRUTTO</span>
              <span className="font-mono tabular-nums text-soil-900">{fmtPLN(quote.totalGross)} PLN</span>
            </div>
          </div>
        </div>

        {/* Payment terms */}
        <div className="mb-6">
          <p className="text-sm font-body text-soil-600">
            <span className="font-medium">Warunki platnosci:</span> {quote.paymentTerms}
          </p>
        </div>

        {/* Payment schedule */}
        {(quote.paymentSchedule ?? []).length > 0 && (
          <div className="mb-6">
            <p className="text-xs text-soil-500 font-body uppercase tracking-wider mb-2">Harmonogram platnosci</p>
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-soil-200">
                  <th className="px-3 py-1.5 text-left text-xs font-semibold text-soil-600 font-body uppercase">Rata</th>
                  <th className="px-3 py-1.5 text-left text-xs font-semibold text-soil-600 font-body uppercase">Termin</th>
                  <th className="px-3 py-1.5 text-right text-xs font-semibold text-soil-600 font-body uppercase">Kwota</th>
                </tr>
              </thead>
              <tbody>
                {[...quote.paymentSchedule!].sort((a, b) => a.sortOrder - b.sortOrder).map((p, pi) => (
                  <tr key={pi} className="border-b border-soil-50">
                    <td className="px-3 py-1.5 text-sm font-body text-soil-800">{p.name}</td>
                    <td className="px-3 py-1.5 text-sm font-body text-soil-600">{fmtDate(p.dueDate)}</td>
                    <td className="px-3 py-1.5 text-sm font-mono tabular-nums text-right text-soil-900 font-medium">{fmtPLN(p.amount)} PLN</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Notes */}
        {quote.notes && (
          <div className="border-t border-soil-200 pt-6 mb-6">
            <p className="text-xs text-soil-500 font-body uppercase tracking-wider mb-2">Uwagi</p>
            <p className="text-sm text-soil-600 font-body whitespace-pre-wrap">{quote.notes}</p>
          </div>
        )}

        {/* Footer */}
        <div className="border-t border-soil-200 pt-4 text-center">
          <p className="text-xs text-soil-400 font-body italic">
            Oferta wygenerowana automatycznie. Nie wymaga podpisu.
          </p>
        </div>
      </div>
    </div>
  );
}
