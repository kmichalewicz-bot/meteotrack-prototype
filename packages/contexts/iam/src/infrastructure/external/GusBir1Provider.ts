import { XMLParser } from 'fast-xml-parser';
import type { CompanyDataProvider, CompanyData } from '../../domain/ports/driven/CompanyDataProvider';
import type * as admin from 'firebase-admin';

// --- SOAP constants ---

const GUS_ACTIONS = {
  LOGIN: 'http://CIS/BIR/PUBL/2014/07/IUslugaBIRzewnPubl/Zaloguj',
  SEARCH: 'http://CIS/BIR/PUBL/2014/07/IUslugaBIRzewnPubl/DaneSzukajPodmioty',
} as const;

const GUS_PROD_URL = 'https://wyszukiwarkaregon.stat.gov.pl/wsBIR/UslugaBIRzewnPubl.svc';
const GUS_TEST_URL = 'https://wyszukiwarkaregontest.stat.gov.pl/wsBIR/UslugaBIRzewnPubl.svc';

const SESSION_TTL_MS = 2 * 60 * 60 * 1000;   // 2h
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;     // 24h

// --- Types for raw GUS response ---

interface GusCompanyRaw {
  Regon: string;
  Nip: string;
  Nazwa: string;
  Wojewodztwo: string;
  Powiat: string;
  Gmina: string;
  Miejscowosc: string;
  KodPocztowy: string;
  Ulica: string;
  NrNieruchomosci: string;
  NrLokalu: string;
  Typ: string;
  SilosID: string;
  MiejscowoscPoczty: string;
  DataZakonczeniaDzialalnosci?: string;
  StatusNip?: string;
}

// --- SOAP helpers ---

function buildEnvelope(action: string, apiUrl: string, body: string): string {
  return `<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope" xmlns:ns="http://CIS/BIR/PUBL/2014/07" xmlns:dat="http://CIS/BIR/PUBL/2014/07/DataContract">
  <soap:Header xmlns:wsa="http://www.w3.org/2005/08/addressing">
    <wsa:Action>${action}</wsa:Action>
    <wsa:To>${apiUrl}</wsa:To>
  </soap:Header>
  <soap:Body>${body}</soap:Body>
</soap:Envelope>`;
}

function buildLoginBody(apiKey: string, apiUrl: string): string {
  return buildEnvelope(
    GUS_ACTIONS.LOGIN,
    apiUrl,
    `<ns:Zaloguj><ns:pKluczUzytkownika>${apiKey}</ns:pKluczUzytkownika></ns:Zaloguj>`,
  );
}

function buildSearchByNipBody(nip: string, apiUrl: string): string {
  return buildEnvelope(
    GUS_ACTIONS.SEARCH,
    apiUrl,
    `<ns:DaneSzukajPodmioty><ns:pParametryWyszukiwania><dat:Nip>${nip}</dat:Nip></ns:pParametryWyszukiwania></ns:DaneSzukajPodmioty>`,
  );
}

function extractTag(tag: string, xml: string): string {
  const open = `<${tag}>`;
  const close = `</${tag}>`;
  const start = xml.indexOf(open);
  if (start === -1) return '';
  const end = xml.indexOf(close, start + open.length);
  if (end === -1) return '';
  return xml.slice(start + open.length, end);
}

function decodeHtmlEntities(encoded: string): string {
  return encoded
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

// --- Company selection logic (from legacy) ---

function pickBestCompany(companies: GusCompanyRaw[]): GusCompanyRaw {
  if (companies.length === 1) return companies[0];

  const active = companies.filter(
    (c) => !c.DataZakonczeniaDzialalnosci || c.DataZakonczeniaDzialalnosci === '',
  );

  const pool = active.length > 0 ? active : companies;

  const farm = pool.find((c) => c.Nazwa.toLowerCase().includes('gospodarstwo'));
  if (farm) return farm;

  if (active.length === 0) {
    return [...companies].sort((a, b) => {
      const da = Date.parse(a.DataZakonczeniaDzialalnosci || '');
      const db = Date.parse(b.DataZakonczeniaDzialalnosci || '');
      return db - da;
    })[0];
  }

  return [...active].sort((a, b) => +b.SilosID - +a.SilosID)[0];
}

/**
 * GUS for sp. z o.o. often returns "NAZWA SP. Z O.O. IMIĘ NAZWISKO"
 * We strip the trailing personal name — keep only the company name part.
 */
function cleanCompanyName(nazwa: string, silosId: string): string {
  // Only applies to osoby fizyczne running spółki (SilosID 2/6)
  // For osoba prawna (SilosID 1) the full name IS the company name
  if (silosId === '1') return nazwa;

  // Pattern: company name (often with legal form) followed by personal name
  // e.g. "AGRO-FARM SP. Z O.O. JAN KOWALSKI" → "AGRO-FARM SP. Z O.O."
  const legalForms = [
    'SP. Z O.O.', 'SP.Z O.O.', 'SPÓŁKA Z O.O.',
    'S.A.', 'SP.J.', 'SP.K.', 'SP.P.', 'S.C.',
    'SPÓŁKA JAWNA', 'SPÓŁKA KOMANDYTOWA',
  ];

  const upper = nazwa.toUpperCase();
  for (const form of legalForms) {
    const idx = upper.indexOf(form);
    if (idx !== -1) {
      return nazwa.slice(0, idx + form.length).trim();
    }
  }

  return nazwa;
}

function mapToCompanyData(raw: GusCompanyRaw): CompanyData {
  const street = [raw.Ulica, raw.NrNieruchomosci, raw.NrLokalu ? `/${raw.NrLokalu}` : '']
    .filter(Boolean)
    .join(' ');

  const isActive = !raw.DataZakonczeniaDzialalnosci || raw.DataZakonczeniaDzialalnosci === '';

  return {
    nip: raw.Nip,
    name: cleanCompanyName(raw.Nazwa, raw.SilosID),
    address: {
      street,
      city: raw.Miejscowosc,
      postalCode: raw.KodPocztowy,
      province: raw.Wojewodztwo?.toLowerCase() ?? '',
    },
    regon: raw.Regon,
    startDate: undefined,
    type: mapSilosToType(raw.SilosID),
    status: isActive ? 'active' : 'inactive',
  };
}

function mapSilosToType(silosId: string): string {
  switch (silosId) {
    case '1': return 'osoba prawna';
    case '2': return 'osoba fizyczna prowadzaca dzialalnosc';
    case '3': return 'jednostka lokalna';
    case '4': return 'osoba fizyczna (rolnik)';
    case '6': return 'osoba fizyczna';
    default: return 'inna';
  }
}

// --- Provider ---

export class GusBir1Provider implements CompanyDataProvider {
  private readonly apiUrl: string;
  private readonly xmlParser: XMLParser;

  constructor(
    private readonly db: admin.firestore.Firestore,
    private readonly apiKey: string,
    private readonly useTestEndpoint = false,
  ) {
    this.apiUrl = useTestEndpoint ? GUS_TEST_URL : GUS_PROD_URL;
    this.xmlParser = new XMLParser({
      ignoreAttributes: true,
      trimValues: true,
    });
  }

  async lookupByNip(nip: string): Promise<CompanyData | null> {
    // 1. Firestore cache
    const cached = await this.getFromCache(nip);
    if (cached) return cached;

    // 2. SOAP call
    const sessionId = await this.getOrCreateSession();
    const soapBody = buildSearchByNipBody(nip, this.apiUrl);

    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/soap+xml;charset=UTF-8',
        sid: sessionId,
      },
      body: soapBody,
    });

    if (!response.ok) {
      console.error(`GUS SOAP error: ${response.status} ${response.statusText}`);
      return null;
    }

    const xml = await response.text();
    const resultXml = extractTag('DaneSzukajPodmiotyResult', xml);
    if (!resultXml) {
      console.warn('GUS: empty DaneSzukajPodmiotyResult');
      return null;
    }

    // GUS returns HTML-encoded XML inside SOAP
    const decoded = decodeHtmlEntities(resultXml);
    const parsed = this.xmlParser.parse(decoded);

    const daneArray = this.extractDaneArray(parsed);
    if (!daneArray || daneArray.length === 0) {
      return null;
    }

    const best = pickBestCompany(daneArray);
    const companyData = mapToCompanyData(best);

    // 3. Cache in Firestore
    await this.saveToCache(nip, companyData);

    return companyData;
  }

  // --- Session management (cached in Firestore) ---

  private async getOrCreateSession(): Promise<string> {
    const ref = this.db.collection('gus_sessions').doc('current');
    const doc = await ref.get();

    if (doc.exists) {
      const data = doc.data()!;
      const age = Date.now() - new Date(data.created_at).getTime();
      if (age < SESSION_TTL_MS && data.session_id) {
        return data.session_id as string;
      }
    }

    return this.login(ref);
  }

  private async login(
    ref: admin.firestore.DocumentReference,
  ): Promise<string> {
    const soapBody = buildLoginBody(this.apiKey, this.apiUrl);

    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/soap+xml;charset=UTF-8' },
      body: soapBody,
    });

    if (!response.ok) {
      throw new Error(`GUS login failed: ${response.status}`);
    }

    const xml = await response.text();
    const sessionId = extractTag('ZalogujResult', xml);

    if (!sessionId) {
      throw new Error('GUS login: empty session ID');
    }

    await ref.set({
      session_id: sessionId,
      created_at: new Date().toISOString(),
    });

    return sessionId;
  }

  // --- Firestore cache ---

  private async getFromCache(nip: string): Promise<CompanyData | null> {
    try {
      const doc = await this.db.collection('gus_cache').doc(nip).get();
      if (!doc.exists) return null;

      const data = doc.data()!;
      const age = Date.now() - new Date(data.fetched_at).getTime();
      if (age > CACHE_TTL_MS) return null;

      return data.company as CompanyData;
    } catch {
      return null;
    }
  }

  private async saveToCache(nip: string, company: CompanyData): Promise<void> {
    try {
      await this.db.collection('gus_cache').doc(nip).set({
        company,
        fetched_at: new Date().toISOString(),
        source: 'gus_bir1',
      });
    } catch (err) {
      console.warn('GUS cache write failed:', err);
    }
  }

  // --- XML parsing ---

  private extractDaneArray(parsed: Record<string, unknown>): GusCompanyRaw[] | null {
    // fast-xml-parser output structure: root > dane (single or array)
    const root = parsed?.root;
    if (!root) return null;

    const dane = (root as Record<string, unknown>).dane;
    if (!dane) return null;

    return Array.isArray(dane) ? dane as GusCompanyRaw[] : [dane as GusCompanyRaw];
  }
}
