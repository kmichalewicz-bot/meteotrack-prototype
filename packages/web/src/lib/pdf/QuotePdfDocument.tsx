import { Document, Page, Text, View } from '@react-pdf/renderer';
import { styles } from './quote-pdf-styles';

// ---------------------------------------------------------------------------
// Types (mirrored from quote-preview-client)
// ---------------------------------------------------------------------------

interface QuoteLineItem {
  id: string; productName: string; description: string;
  quantity: number; quantityUnit: string;
  unitPriceNet: number; discountPercent: number;
  totalNet: number; vatAmount: number; totalGross: number;
  sortOrder: number;
}

interface QuoteZoneProduct {
  productName: string; quantity: number; unit: string;
  unitPrice: number; discountPercent: number;
  lineNet: number; lineGross: number;
}

interface QuoteZone {
  zoneName: string; zoneAreaHa: number;
  products: QuoteZoneProduct[];
}

interface QuoteFieldScope {
  fieldName: string; areaHa: number;
  zones: QuoteZone[];
  subtotalNet: number; subtotalGross: number;
}

interface PaymentInstallment {
  name: string; dueDate: { seconds: number }; amount: number; sortOrder: number;
}

export interface QuotePdfData {
  quoteNumber: string; version: number;
  companyName: string; companyNip: string | null;
  contactName: string; title: string; season: string;
  lineItems: QuoteLineItem[];
  fieldScopes?: QuoteFieldScope[];
  paymentSchedule?: PaymentInstallment[];
  subtotalNet: number; discountAmount: number;
  totalNet: number; vatAmount: number; totalGross: number;
  validUntil: { seconds: number }; paymentTerms: string;
  notes: string | null;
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
// Component
// ---------------------------------------------------------------------------

export function QuotePdfDocument({ quote }: { quote: QuotePdfData }) {
  const items = [...(quote.lineItems ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>MeteoTrack</Text>
            <Text style={styles.logoSub}>Meteotrack Sp. z o.o.</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.offerTitle}>OFERTA</Text>
            <Text style={styles.headerMeta}>
              {quote.quoteNumber} v{quote.version}  |  {fmtDate(quote.createdAt)}
            </Text>
            <Text style={styles.headerMeta}>Wazna do: {fmtDate(quote.validUntil)}</Text>
          </View>
        </View>

        {/* Seller / Buyer */}
        <View style={styles.twoCol}>
          <View style={styles.colHalf}>
            <Text style={styles.label}>Sprzedawca</Text>
            <Text style={styles.valueBold}>Meteotrack Sp. z o.o.</Text>
            <Text style={styles.value}>ul. Przykladowa 1, 00-001 Warszawa</Text>
          </View>
          <View style={styles.colHalf}>
            <Text style={styles.label}>Nabywca</Text>
            <Text style={styles.valueBold}>{quote.companyName}</Text>
            {quote.companyNip && <Text style={styles.value}>NIP: {quote.companyNip}</Text>}
            <Text style={styles.value}>Kontakt: {quote.contactName}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>{quote.title} | Sezon {quote.season}</Text>

        {/* Line Items Table */}
        {items.length > 0 && (
          <View>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderCell, { width: 20 }]}>Lp.</Text>
              <Text style={[styles.tableHeaderCell, { flex: 1 }]}>Produkt</Text>
              <Text style={[styles.tableHeaderCell, { width: 40, textAlign: 'right' }]}>Ilosc</Text>
              <Text style={[styles.tableHeaderCell, { width: 30 }]}>Jn.</Text>
              <Text style={[styles.tableHeaderCell, { width: 55, textAlign: 'right' }]}>Cena</Text>
              <Text style={[styles.tableHeaderCell, { width: 55, textAlign: 'right' }]}>Netto</Text>
              <Text style={[styles.tableHeaderCell, { width: 55, textAlign: 'right' }]}>Brutto</Text>
            </View>
            {items.map((li, idx) => (
              <View key={li.id} style={idx % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                <Text style={[styles.tableCell, { width: 20 }]}>{idx + 1}</Text>
                <Text style={[styles.tableCellBold, { flex: 1 }]}>{li.productName}</Text>
                <Text style={[styles.tableCellRight, { width: 40 }]}>{li.quantity}</Text>
                <Text style={[styles.tableCell, { width: 30 }]}>{li.quantityUnit}</Text>
                <Text style={[styles.tableCellRight, { width: 55 }]}>{fmtPLN(li.unitPriceNet)}</Text>
                <Text style={[styles.tableCellRight, { width: 55 }]}>{fmtPLN(li.totalNet)}</Text>
                <Text style={[styles.tableCellRight, { width: 55 }]}>{fmtPLN(li.totalGross)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Field Scopes */}
        {(quote.fieldScopes ?? []).length > 0 && (
          <View>
            <Text style={styles.sectionTitle}>Zakres prac per strefa</Text>
            {quote.fieldScopes!.map((fs, fi) => (
              <View key={fi} style={{ marginBottom: 8 }}>
                <Text style={styles.valueBold}>{fs.fieldName} ({fs.areaHa} ha)</Text>
                <View style={[styles.tableHeader, { marginTop: 4 }]}>
                  <Text style={[styles.tableHeaderCell, { flex: 1 }]}>Strefa</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 1 }]}>Produkt</Text>
                  <Text style={[styles.tableHeaderCell, { width: 40, textAlign: 'right' }]}>Ilosc</Text>
                  <Text style={[styles.tableHeaderCell, { width: 55, textAlign: 'right' }]}>Netto</Text>
                  <Text style={[styles.tableHeaderCell, { width: 55, textAlign: 'right' }]}>Brutto</Text>
                </View>
                {fs.zones.flatMap((z, zi) =>
                  z.products.map((p, pi) => (
                    <View key={`${zi}-${pi}`} style={(zi + pi) % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                      <Text style={[styles.tableCell, { flex: 1 }]}>{z.zoneName}</Text>
                      <Text style={[styles.tableCellBold, { flex: 1 }]}>{p.productName}</Text>
                      <Text style={[styles.tableCellRight, { width: 40 }]}>{p.quantity} {p.unit}</Text>
                      <Text style={[styles.tableCellRight, { width: 55 }]}>{fmtPLN(p.lineNet)}</Text>
                      <Text style={[styles.tableCellRight, { width: 55 }]}>{fmtPLN(p.lineGross)}</Text>
                    </View>
                  )),
                )}
              </View>
            ))}
          </View>
        )}

        {/* Financial Summary */}
        <View style={{ marginTop: 16 }}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Suma netto</Text>
            <Text style={styles.summaryValue}>{fmtPLN(quote.subtotalNet)} PLN</Text>
          </View>
          {quote.discountAmount > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Rabat</Text>
              <Text style={styles.summaryValue}>-{fmtPLN(quote.discountAmount)} PLN</Text>
            </View>
          )}
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Netto po rabacie</Text>
            <Text style={styles.summaryValue}>{fmtPLN(quote.totalNet)} PLN</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>VAT</Text>
            <Text style={styles.summaryValue}>{fmtPLN(quote.vatAmount)} PLN</Text>
          </View>
          <View style={styles.summaryTotal}>
            <Text style={styles.summaryTotalLabel}>RAZEM BRUTTO</Text>
            <Text style={styles.summaryTotalValue}>{fmtPLN(quote.totalGross)} PLN</Text>
          </View>
        </View>

        {/* Payment Schedule */}
        {(quote.paymentSchedule ?? []).length > 0 && (
          <View>
            <Text style={styles.sectionTitle}>Harmonogram platnosci</Text>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderCell, { flex: 1 }]}>Rata</Text>
              <Text style={[styles.tableHeaderCell, { width: 70 }]}>Termin</Text>
              <Text style={[styles.tableHeaderCell, { width: 70, textAlign: 'right' }]}>Kwota</Text>
            </View>
            {[...quote.paymentSchedule!].sort((a, b) => a.sortOrder - b.sortOrder).map((p, i) => (
              <View key={i} style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                <Text style={[styles.tableCell, { flex: 1 }]}>{p.name}</Text>
                <Text style={[styles.tableCell, { width: 70 }]}>{fmtDate(p.dueDate)}</Text>
                <Text style={[styles.tableCellRight, { width: 70 }]}>{fmtPLN(p.amount)} PLN</Text>
              </View>
            ))}
          </View>
        )}

        {/* Notes */}
        {quote.notes && (
          <View style={styles.notes}>
            <Text style={styles.label}>Uwagi</Text>
            <Text style={styles.value}>{quote.notes}</Text>
          </View>
        )}

        {/* Footer */}
        <Text style={styles.footer}>
          Oferta wygenerowana automatycznie. Nie wymaga podpisu. | Meteotrack Sp. z o.o.
        </Text>
      </Page>
    </Document>
  );
}
