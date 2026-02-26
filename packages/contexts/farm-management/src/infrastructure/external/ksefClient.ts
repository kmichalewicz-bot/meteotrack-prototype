import { XMLParser } from 'fast-xml-parser';

const KSEF_TEST_URL = 'https://ksef-test.mf.gov.pl/api';
const KSEF_PROD_URL = 'https://ksef.mf.gov.pl/api';

export interface KsefConfig {
  nip: string;
  token: string;
  environment: 'test' | 'production';
}

export interface KsefInvoiceHeader {
  ksefReferenceNumber: string;
  invoiceNumber: string;
  subjectNip: string;
  subjectName: string;
  invoicingDate: string;
  grossValue: number;
  currency: string;
}

export interface KsefInvoiceLine {
  productName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  netValue: number;
  grossValue: number;
  vatRate: string;
}

export interface KsefParsedInvoice {
  ksefReferenceNumber: string;
  invoiceNumber: string;
  issueDate: string;
  supplierNip: string;
  supplierName: string;
  buyerNip: string;
  buyerName: string;
  netTotal: number;
  vatTotal: number;
  grossTotal: number;
  currency: string;
  lines: KsefInvoiceLine[];
}

export class KsefClient {
  private baseUrl: string;
  private sessionToken: string | null = null;

  constructor(private config: KsefConfig) {
    this.baseUrl = config.environment === 'test' ? KSEF_TEST_URL : KSEF_PROD_URL;
  }

  async initSession(): Promise<void> {
    // Step 1: Get authorisation challenge
    const challengeRes = await fetch(`${this.baseUrl}/online/Session/AuthorisationChallenge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contextIdentifier: {
          type: 'onip',
          identifier: this.config.nip,
        },
      }),
    });

    if (!challengeRes.ok) {
      const text = await challengeRes.text();
      throw new Error(`KSeF AuthorisationChallenge failed: ${challengeRes.status} ${text}`);
    }

    const challengeData = await challengeRes.json() as { challenge: string; timestamp: string };

    // Step 2: Init session with token
    const initRes = await fetch(`${this.baseUrl}/online/Session/InitToken`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        context: {
          contextIdentifier: {
            type: 'onip',
            identifier: this.config.nip,
          },
          token: this.config.token,
          challenge: challengeData.challenge,
        },
      }),
    });

    if (!initRes.ok) {
      const text = await initRes.text();
      throw new Error(`KSeF InitToken failed: ${initRes.status} ${text}`);
    }

    const sessionData = await initRes.json() as { sessionToken: { token: string } };
    this.sessionToken = sessionData.sessionToken.token;
  }

  async queryInvoices(dateFrom: string, dateTo: string): Promise<KsefInvoiceHeader[]> {
    if (!this.sessionToken) throw new Error('Session not initialized');

    const res = await fetch(
      `${this.baseUrl}/online/Query/Invoice/Sync?PageSize=100&PageOffset=0`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'SessionToken': this.sessionToken,
        },
        body: JSON.stringify({
          queryCriteria: {
            subjectType: 'subject2', // invoices received (as buyer)
            type: 'incremental',
            acquisitionTimestampThresholdFrom: dateFrom,
            acquisitionTimestampThresholdTo: dateTo,
          },
        }),
      },
    );

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`KSeF Query failed: ${res.status} ${text}`);
    }

    const data = await res.json() as {
      invoiceHeaderList?: Array<{
        invoiceReferenceNumber: string;
        ksefReferenceNumber: string;
        invoicingDate: string;
        subjectBy?: { issuedByIdentifier?: { identifier: string }; issuedByName?: { fullName: string } };
        grossValue?: string;
        currency?: string;
      }>;
    };

    return (data.invoiceHeaderList ?? []).map((h) => ({
      ksefReferenceNumber: h.ksefReferenceNumber,
      invoiceNumber: h.invoiceReferenceNumber ?? h.ksefReferenceNumber,
      subjectNip: h.subjectBy?.issuedByIdentifier?.identifier ?? '',
      subjectName: h.subjectBy?.issuedByName?.fullName ?? '',
      invoicingDate: h.invoicingDate,
      grossValue: parseFloat(h.grossValue ?? '0'),
      currency: h.currency ?? 'PLN',
    }));
  }

  async getInvoice(ksefReferenceNumber: string): Promise<string> {
    if (!this.sessionToken) throw new Error('Session not initialized');

    const res = await fetch(
      `${this.baseUrl}/online/Invoice/Get/${ksefReferenceNumber}`,
      {
        method: 'GET',
        headers: { 'SessionToken': this.sessionToken },
      },
    );

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`KSeF GetInvoice failed: ${res.status} ${text}`);
    }

    return res.text();
  }

  async terminateSession(): Promise<void> {
    if (!this.sessionToken) return;
    try {
      await fetch(`${this.baseUrl}/online/Session/Terminate`, {
        method: 'GET',
        headers: { 'SessionToken': this.sessionToken },
      });
    } catch {
      // Best effort
    }
    this.sessionToken = null;
  }

  parseInvoiceXml(xml: string, ksefReferenceNumber: string): KsefParsedInvoice {
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      removeNSPrefix: true,
    });

    const doc = parser.parse(xml);

    // Navigate FA(2) structure: Faktura > Naglowek, Podmiot1, Podmiot2, Fa
    const faktura = doc.Faktura ?? doc['tns:Faktura'] ?? Object.values(doc)[0];
    if (!faktura) {
      throw new Error('Could not parse invoice XML: no Faktura root element');
    }

    const naglowek = faktura.Naglowek ?? {};
    const podmiot1 = faktura.Podmiot1 ?? {}; // Seller
    const podmiot2 = faktura.Podmiot2 ?? {}; // Buyer
    const fa = faktura.Fa ?? {};

    // Extract supplier (Podmiot1 = sprzedawca)
    const sprzedawca = podmiot1.DaneIdentyfikacyjne ?? podmiot1.PrefiksPodat662 ?? {};
    const supplierNip = sprzedawca.NIP ?? podmiot1.NIP ?? '';
    const supplierName = sprzedawca.Nazwa ?? sprzedawca.PelnaNazwa ?? podmiot1.Nazwa ?? '';

    // Extract buyer (Podmiot2 = nabywca)
    const nabywca = podmiot2.DaneIdentyfikacyjne ?? {};
    const buyerNip = nabywca.NIP ?? podmiot2.NIP ?? '';
    const buyerName = nabywca.Nazwa ?? nabywca.PelnaNazwa ?? podmiot2.Nazwa ?? '';

    // Extract invoice header
    const invoiceNumber = fa.NrFaKSeF ?? fa.P_2 ?? naglowek.DataWytworzeniaFa ?? ksefReferenceNumber;
    const issueDate = fa.P_1 ?? naglowek.DataWytworzeniaFa ?? '';

    // Extract line items (FaWiersze > FaWiersz)
    const wiersze = fa.FaWiersze ?? {};
    let wierszeList = wiersze.FaWiersz ?? [];
    if (!Array.isArray(wierszeList)) wierszeList = [wierszeList];

    const lines: KsefInvoiceLine[] = wierszeList
      .filter((w: Record<string, unknown>) => w != null)
      .map((w: Record<string, unknown>) => ({
        productName: (w.P_7 as string) ?? '',
        quantity: parseFloat(w.P_8B as string ?? '0'),
        unit: (w.P_8A as string) ?? 'szt',
        unitPrice: parseFloat(w.P_9A as string ?? w.P_9B as string ?? '0'),
        netValue: parseFloat(w.P_11 as string ?? '0'),
        grossValue: parseFloat(w.P_11A as string ?? w.P_11 as string ?? '0'),
        vatRate: (w.P_12 as string) ?? '23',
      }));

    // Totals
    const netTotal = parseFloat(fa.P_13_1 as string ?? '0');
    const vatTotal = parseFloat(fa.P_14_1 as string ?? '0');
    const grossTotal = parseFloat(fa.P_15 as string ?? '0');

    return {
      ksefReferenceNumber,
      invoiceNumber,
      issueDate,
      supplierNip,
      supplierName,
      buyerNip,
      buyerName,
      netTotal,
      vatTotal,
      grossTotal,
      currency: fa.KodWaluty ?? 'PLN',
      lines,
    };
  }
}
