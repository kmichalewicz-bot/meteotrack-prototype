# #48 Sales CRM - Specyfikacja szczegolowa

> **Status**: DRAFT - DDD v1
> **Priorytet**: P1 - Wewnetrzne narzedzie sprzedazy
> **Zrodlo prawdy**: Ten plik + `master-spec.md` + analiza kodu `@meteotrack/ctx-crm`
> **Bounded Context**: `crm` (`packages/contexts/crm/`)
> **Platforma**: Web only (panel wewnetrzny)
> **Uzytkownicy**: Pracownicy Meteotrack (@getmeteotrack.com) - narzedzie wewnetrzne
> **Powiazane aplikacje**: #48 Sales CRM, #53 Offer Creator, #54 Offer Viewer, #56 Sales Analyzer

---

## 1. Zakres modulu

Sales CRM to **wewnetrzne narzedzie sprzedazowe** dla zespolu Meteotrack. Sluzy do zarzadzania calym procesem sprzedazy uslug agronomicznych - od pierwszego kontaktu z rolnikiem/firma, przez tworzenie ofert i negocjacje, az po zamkniecie deala. Jest to **najwiekszy kontekst w codebase** (213 plikow .ts).

Modul odpowiada za:

- Zarzadzanie kontaktami i firmami (klientami)
- Prowadzenie pipeline'ow sprzedazowych z konfigurowanymi etapami
- Tworzenie i sledzenie dealow (szans sprzedazowych)
- Generowanie i wysylanie ofert (quoteow) z kalkulacja cen, marzy i VAT
- Katalog produktow CRM z modelami cenowymi i komponentami kosztow
- Rejestrowanie aktywnosci sprzedazowych (rozmowy, emaile, spotkania, wizyty)
- Dashboard z zagregowanymi statystykami sprzedazy

### Granica odpowiedzialnosci

| Odpowiada CRM (#48) | Odpowiada inny kontekst |
|----------------------|------------------------|
| Kontakty i firmy (lead management) | Konta uzytkownikow platformy (iam #10) |
| Pipeline sprzedazowy i deale | Faktury i platnosci (billing) |
| Oferty (quotes) z cenami | Zamowienia i realizacja uslug |
| Katalog produktow CRM (ceny, marze) | Definicje uslug platformy |
| Aktywnosci sprzedazowe | Powiadomienia systemowe |
| Dashboard sprzedazowy | Analityka uzycia platformy |

### KRYTYCZNA LUKA

Kontekst CRM **NIE jest wymieniony** w `ddd-architecture.md`. To wymaga pilnego uzupelnienia - CRM jest najwiekszym kontekstem w codebase i musi byc formalnie udokumentowany w architekturze DDD.

---

## 2. Model domenowy

### 2.1 Aggregate Roots (7)

#### 2.1.1 Contact (Kontakt)

Reprezentuje osobe po stronie klienta - decydenta, technika lub osobe do rozliczen.

```typescript
interface ContactProps {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  position: string;
  role: ContactRole;                    // 'decision_maker' | 'technical' | 'billing' | 'other'
  preferredContactMethod: string;
  companyId: CompanyId;
  notes: string;
  tags: string[];
  ownerId: UserId;                      // Opiekun (pracownik Meteotrack)
  status: 'active' | 'archived';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Komendy**:
- `updateDetails()` - aktualizacja danych kontaktu
- `assignToCompany()` - przypisanie do firmy
- `archive()` - archiwizacja kontaktu
- `addTag()` / `removeTag()` - zarzadzanie tagami

**Eventy**: `crm.contact.created`, `crm.contact.updated`, `crm.contact.archived`

---

#### 2.1.2 Company (Firma)

Reprezentuje firme/gospodarstwo klienta z pelnym adresem i danymi formalnymi (NIP, forma prawna).

```typescript
type LegalEntityType = 'sole_proprietor' | 'sp_z_oo' | 'spolka_cywilna' | 'spoldzielnia' | 'other';

interface CompanyProps {
  name: string;
  nip: string;                          // NIP (Polski identyfikator podatkowy)
  legalEntityType: LegalEntityType;
  address: Address;                     // street, city, postalCode, voivodeship, powiat, gmina
  totalHectares: number;
  mainCrops: string[];
  farmCount: number;
  website: string;
  notes: string;
  tags: string[];
  ownerId: UserId;
  meteotrackAccountId: AccountId | null; // Link do kontekstu farm-management
  status: 'active' | 'archived';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Komendy**:
- `updateDetails()` - aktualizacja danych firmy
- `archive()` - archiwizacja firmy
- `addTag()` / `removeTag()` - zarzadzanie tagami

**Eventy**: `crm.company.created`, `crm.company.updated`, `crm.company.archived`

---

#### 2.1.3 Deal (Szansa sprzedazowa)

Reprezentuje szanse sprzedazowa z pozycjami (line items), automatyczna kalkulacja wartosci i przejsciami miedzy etapami pipeline.

```typescript
type DealStatus = 'open' | 'won' | 'lost' | 'seasonal_hold';

interface DealLineItem {
  productId: CrmProductId;
  productName: string;
  farmName: string;
  farmHectares: number;
  quantity: number;
  quantityUnit: string;
  unitPrice: number;                    // PLN
  unitCost: number;                     // PLN
  discountPercent: number;
  totalNet: number;                     // auto-computed
  totalCost: number;                    // auto-computed
  marginNet: number;                    // auto-computed
  sortOrder: number;
}

interface DealProps {
  name: string;
  companyId: CompanyId;
  contactId: ContactId;
  pipelineId: PipelineId;
  stageId: StageId;
  value: Money;                         // auto-computed z lineItems
  currency: 'PLN';
  season: Season;
  expectedCloseDate: Timestamp;
  stageEnteredAt: Timestamp;
  lineItems: DealLineItem[];
  ownerId: UserId;
  lostReason: string | null;
  notes: string;
  tags: string[];
  status: DealStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Komendy**:
- `updateDetails()` - aktualizacja danych deala
- `moveStage()` - przeniesienie do innego etapu pipeline
- `addLineItem()` / `removeLineItem()` / `updateLineItem()` - zarzadzanie pozycjami
- `markWon()` - oznaczenie jako wygrany
- `markLost()` - oznaczenie jako przegrany (z powodem)
- `markSeasonalHold()` - wstrzymanie sezonowe

**Eventy**: `crm.deal.created`, `crm.deal.updated`, `crm.deal.stage_moved`, `crm.deal.won`, `crm.deal.lost`, `crm.deal.seasonal_hold`

---

#### 2.1.4 Quote (Oferta)

Reprezentuje formalna oferte handlowa z pozycjami, VAT, rabatami i cyklem zycia (draft -> sent -> viewed -> accepted/rejected).

```typescript
type QuoteStatus = 'draft' | 'sent' | 'viewed' | 'accepted' | 'rejected' | 'expired' | 'superseded';
type DiscountType = 'percentage' | 'fixed' | 'none';

interface QuoteLineItem {
  productId: CrmProductId;
  productName: string;
  farmName: string;
  farmHectares: number;
  quantity: number;
  quantityUnit: string;
  unitPrice: number;
  unitCost: number;
  discountPercent: number;
  vatRate: number;                      // np. 0.23 (23% VAT)
  totalNet: number;
  totalCost: number;
  marginNet: number;
  sortOrder: number;
}

interface QuoteProps {
  quoteNumber: QuoteNumber;             // np. "Q-2025-0042"
  version: number;
  dealId: DealId;
  companyId: CompanyId;
  contactId: ContactId;
  ownerId: UserId;
  title: string;
  season: Season;
  lineItems: QuoteLineItem[];
  subtotalNet: number;                  // auto-computed
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;               // auto-computed
  totalNet: number;                     // auto-computed
  vatAmount: number;                    // auto-computed
  totalGross: number;                   // auto-computed
  validUntil: Timestamp;
  paymentTerms: string;
  notes: string;
  status: QuoteStatus;
  sentAt: Timestamp | null;
  viewedAt: Timestamp | null;
  acceptedAt: Timestamp | null;
  rejectedAt: Timestamp | null;
  pdfUrl: string | null;
  shareToken: string;                   // publiczny token do podgladu oferty
  templateId: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Komendy**:
- `updateDetails()` - aktualizacja danych oferty
- `addLineItem()` / `removeLineItem()` / `updateLineItem()` - zarzadzanie pozycjami
- `recalculate()` - przeliczenie kwot (subtotal, VAT, gross)
- `markSent()` - oznaczenie jako wyslana
- `markViewed()` - oznaczenie jako przejrzana (przez klienta)
- `markAccepted()` - zaakceptowana przez klienta
- `markRejected()` - odrzucona przez klienta
- `markExpired()` - wygasla
- `markSuperseded()` - zastapiona nowsza wersja

**Eventy**: `crm.quote.created`, `crm.quote.updated`, `crm.quote.sent`, `crm.quote.viewed`, `crm.quote.accepted`, `crm.quote.rejected`

---

#### 2.1.5 Pipeline (Lejek sprzedazowy)

Reprezentuje konfigurowalny pipeline sprzedazowy z etapami, prawdopodobienstwami i kolorami.

```typescript
type StageType = 'open' | 'won' | 'lost' | 'hold';

interface PipelineStage {
  id: StageId;
  name: string;                         // np. "Kontakt", "Demo", "Oferta", "Negocjacje"
  probability: number;                  // 0-100%
  rottingDays: number;                  // ile dni bez aktywnosci = "gnije"
  color: string;                        // hex
  sortOrder: number;
  type: StageType;
}

interface PipelineProps {
  name: string;
  description: string;
  isDefault: boolean;
  stages: PipelineStage[];
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Komendy**:
- `updateDetails()` - aktualizacja nazwy/opisu
- `addStage()` / `removeStage()` / `reorderStages()` - zarzadzanie etapami
- `setDefault()` - ustawienie jako domyslny pipeline
- `deactivate()` - dezaktywacja

---

#### 2.1.6 CrmProduct (Produkt CRM)

Reprezentuje produkt/usluge w katalogu CRM z modelami cenowymi, komponentami kosztow i kalkulacja marzy.

```typescript
type ProductCategory = 'monitoring' | 'advisory' | 'input' | 'equipment' | 'bundle' | 'subscription' | 'lab_service';
type PricingModel = 'per_hectare' | 'flat' | 'per_unit' | 'tiered' | 'subscription';

interface CostComponent {
  type: string;
  name: string;
  costPerUnit: number;
  unit: string;
  externalPartnerId: string | null;
  notes: string;
}

interface PriceTier {
  minQuantity: number;
  maxQuantity: number;
  pricePerUnit: number;
}

interface CrmProductProps {
  name: string;
  shortName: string;
  description: string;
  category: ProductCategory;
  pricingModel: PricingModel;
  basePrice: number;
  priceUnit: string;
  currency: 'PLN';
  vatRate: number;                      // np. 0.23
  costComponents: CostComponent[];
  totalCostPerUnit: number;             // auto-computed z costComponents
  marginPercent: number;                // auto-computed (basePrice - totalCost) / basePrice
  tiers: PriceTier[];
  seasonalAvailability: string[];
  applicableCrops: string[];
  isActive: boolean;
  sortOrder: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Komendy**:
- `updateDetails()` - aktualizacja danych produktu
- `updatePricing()` - zmiana cennika
- `addCostComponent()` / `removeCostComponent()` / `updateCostComponent()` - zarzadzanie kosztami
- `deactivate()` / `activate()` - aktywacja/dezaktywacja

---

#### 2.1.7 Activity (Aktywnosc)

Reprezentuje aktywnosc sprzedazowa - rozmowy telefoniczne, emaile, spotkania, wizyty polowe, notatki, zadania.

```typescript
type ActivityType = 'call' | 'email' | 'meeting' | 'visit' | 'note' | 'task' | 'system';
type ActivitySource = 'manual' | 'system' | 'automation';

interface ActivityProps {
  type: ActivityType;
  subject: string;
  body: string;
  contactId: ContactId | null;
  companyId: CompanyId | null;
  dealId: DealId | null;
  quoteId: QuoteId | null;
  callDuration: number | null;          // sekundy
  callDirection: 'inbound' | 'outbound' | null;
  createdBy: UserId;
  assignedTo: UserId | null;
  dueDate: Timestamp | null;
  completedAt: Timestamp | null;
  source: ActivitySource;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Komendy**:
- `complete()` - oznaczenie jako wykonane
- `assignTo()` - przypisanie do pracownika

---

### 2.2 Value Objects

| Value Object | Opis | Przyklad |
|-------------|------|---------|
| `Money` | Kwota z waluta | `{ amount: 1500.00, currency: 'PLN' }` |
| `Address` | Pelny adres z podzialem administracyjnym | `{ street, city, postalCode, voivodeship, powiat, gmina }` |
| `ContactRole` | Rola kontaktu w firmie | `'decision_maker'`, `'technical'`, `'billing'`, `'other'` |
| `Season` | Sezon rolniczy | `'2024/2025'` |
| `QuoteNumber` | Numer oferty (unikalny, sekwencyjny) | `'Q-2025-0042'` |
| `PriceTier` | Prog cenowy (ilosc min/max + cena) | `{ minQuantity: 100, maxQuantity: 500, pricePerUnit: 12.50 }` |

---

## 3. Use Cases

### 3.1 Commands (mutacje)

| # | Command | Aggregate | Opis |
|---|---------|-----------|------|
| C1 | CreateContact | Contact | Utworzenie nowego kontaktu |
| C2 | UpdateContact | Contact | Aktualizacja danych kontaktu |
| C3 | ArchiveContact | Contact | Archiwizacja kontaktu |
| C4 | CreateCompany | Company | Utworzenie nowej firmy |
| C5 | UpdateCompany | Company | Aktualizacja danych firmy |
| C6 | ArchiveCompany | Company | Archiwizacja firmy |
| C7 | CreateDeal | Deal | Utworzenie nowej szansy sprzedazowej |
| C8 | UpdateDeal | Deal | Aktualizacja danych deala |
| C9 | MoveDealStage | Deal | Przeniesienie deala do innego etapu |
| C10 | AddDealLineItem | Deal | Dodanie pozycji do deala |
| C11 | RemoveDealLineItem | Deal | Usuniecie pozycji z deala |
| C12 | UpdateDealLineItem | Deal | Aktualizacja pozycji deala |
| C13 | MarkDealWon | Deal | Oznaczenie deala jako wygrany |
| C14 | MarkDealLost | Deal | Oznaczenie deala jako przegrany |
| C15 | MarkDealSeasonalHold | Deal | Wstrzymanie deala na sezon |
| C16 | CreateQuote | Quote | Utworzenie nowej oferty |
| C17 | UpdateQuote | Quote | Aktualizacja danych oferty |
| C18 | AddQuoteLineItem | Quote | Dodanie pozycji do oferty |
| C19 | RemoveQuoteLineItem | Quote | Usuniecie pozycji z oferty |
| C20 | UpdateQuoteLineItem | Quote | Aktualizacja pozycji oferty |
| C21 | RecalculateQuote | Quote | Przeliczenie kwot oferty |
| C22 | SendQuote | Quote | Wyslanie oferty do klienta |
| C23 | MarkQuoteViewed | Quote | Oznaczenie oferty jako przejrzana |
| C24 | AcceptQuote | Quote | Akceptacja oferty przez klienta |
| C25 | RejectQuote | Quote | Odrzucenie oferty przez klienta |
| C26 | CreateCrmProduct | CrmProduct | Utworzenie produktu w katalogu |
| C27 | UpdateCrmProduct | CrmProduct | Aktualizacja produktu |
| C28 | CreatePipeline | Pipeline | Utworzenie nowego pipeline |
| C29 | UpdatePipeline | Pipeline | Aktualizacja pipeline (etapy, kolejnosc) |
| C30 | CreateActivity | Activity | Zarejestrowanie aktywnosci |
| C31 | CompleteActivity | Activity | Oznaczenie aktywnosci jako wykonanej |

### 3.2 Queries (odczyty)

| # | Query | Opis |
|---|-------|------|
| Q1 | ListContacts | Lista kontaktow z filtrowaniem i paginacja |
| Q2 | GetContact | Szczegoly kontaktu |
| Q3 | ListCompanies | Lista firm z filtrowaniem i paginacja |
| Q4 | GetCompany | Szczegoly firmy |
| Q5 | ListDeals | Lista dealow z filtrowaniem |
| Q6 | GetDeal | Szczegoly deala |
| Q7 | ListDealsByStage | Deale pogrupowane wg etapow (widok Kanban) |
| Q8 | ListQuotes | Lista ofert z filtrowaniem |
| Q9 | GetQuote | Szczegoly oferty |
| Q10 | GetQuoteByToken | Publiczny podglad oferty (bez autentykacji) |
| Q11 | ListCrmProducts | Lista produktow CRM |
| Q12 | GetPipeline | Szczegoly pipeline z etapami |
| Q13 | ListPipelines | Lista pipeline'ow |
| Q14 | ListActivities | Lista aktywnosci (per kontakt/firma/deal) |
| Q15 | GetDashboardStats | Zagregowane statystyki sprzedazy |

---

## 4. API Endpoints (Cloud Functions)

Wszystkie endpointy to **POST** (convention over REST). Wszystkie wymagaja autentykacji staff-only (`@getmeteotrack.com`), z wyjatkiem `getQuoteByToken`, ktory jest publiczny.

### 4.1 Contacts (5 endpointow)

```
POST /api/crm/contacts/create          -> CreateContact
POST /api/crm/contacts/update          -> UpdateContact
POST /api/crm/contacts/get             -> GetContact
POST /api/crm/contacts/list            -> ListContacts
POST /api/crm/contacts/archive         -> ArchiveContact
```

### 4.2 Companies (5 endpointow)

```
POST /api/crm/companies/create         -> CreateCompany
POST /api/crm/companies/update         -> UpdateCompany
POST /api/crm/companies/get            -> GetCompany
POST /api/crm/companies/list           -> ListCompanies
POST /api/crm/companies/archive        -> ArchiveCompany
```

### 4.3 Deals (6 endpointow)

```
POST /api/crm/deals/create             -> CreateDeal
POST /api/crm/deals/update             -> UpdateDeal
POST /api/crm/deals/get                -> GetDeal
POST /api/crm/deals/list               -> ListDeals
POST /api/crm/deals/listByStage        -> ListDealsByStage (Kanban view)
POST /api/crm/deals/moveStage          -> MoveDealStage
```

### 4.4 Quotes (6 endpointow)

```
POST /api/crm/quotes/create            -> CreateQuote
POST /api/crm/quotes/update            -> UpdateQuote
POST /api/crm/quotes/get               -> GetQuote
POST /api/crm/quotes/list              -> ListQuotes
POST /api/crm/quotes/send              -> SendQuote
GET  /api/crm/quotes/view/{shareToken} -> GetQuoteByToken (PUBLICZNY - bez auth)
```

### 4.5 Products (3 endpointy)

```
POST /api/crm/products/create          -> CreateCrmProduct
POST /api/crm/products/update          -> UpdateCrmProduct
POST /api/crm/products/list            -> ListCrmProducts
```

### 4.6 Pipelines (4 endpointy)

```
POST /api/crm/pipelines/create         -> CreatePipeline
POST /api/crm/pipelines/update         -> UpdatePipeline
POST /api/crm/pipelines/get            -> GetPipeline
POST /api/crm/pipelines/list           -> ListPipelines
```

### 4.7 Activities (2 endpointy)

```
POST /api/crm/activities/create        -> CreateActivity
POST /api/crm/activities/list          -> ListActivities
```

### 4.8 Dashboard (1 endpoint)

```
POST /api/crm/dashboard/stats          -> GetDashboardStats
```

**Lacznie**: 28 Cloud Function endpoints (32 z sub-operacjami)

---

## 5. Domain Events

| Event | Emitowany przez | Opis | Potencjalni konsumenci |
|-------|----------------|------|----------------------|
| `crm.contact.created` | Contact | Nowy kontakt | Activity log, analytics |
| `crm.contact.updated` | Contact | Aktualizacja kontaktu | Activity log |
| `crm.contact.archived` | Contact | Archiwizacja kontaktu | Activity log |
| `crm.company.created` | Company | Nowa firma | Activity log, analytics |
| `crm.company.updated` | Company | Aktualizacja firmy | Activity log |
| `crm.company.archived` | Company | Archiwizacja firmy | Activity log |
| `crm.deal.created` | Deal | Nowy deal | Activity log, dashboard |
| `crm.deal.updated` | Deal | Aktualizacja deala | Activity log |
| `crm.deal.stage_moved` | Deal | Zmiana etapu | Activity log, dashboard, notifications |
| `crm.deal.won` | Deal | Deal wygrany | Billing (tworzenie zamowienia), analytics |
| `crm.deal.lost` | Deal | Deal przegrany | Analytics, feedback loop |
| `crm.deal.seasonal_hold` | Deal | Wstrzymanie sezonowe | Scheduler (auto-przypomnienie) |
| `crm.quote.created` | Quote | Nowa oferta | Activity log |
| `crm.quote.updated` | Quote | Aktualizacja oferty | Activity log |
| `crm.quote.sent` | Quote | Oferta wyslana | Activity log, notifications |
| `crm.quote.viewed` | Quote | Klient przejrzal oferte | Activity log, notifications (real-time!) |
| `crm.quote.accepted` | Quote | Oferta zaakceptowana | Billing, deal auto-update, analytics |
| `crm.quote.rejected` | Quote | Oferta odrzucona | Activity log, deal update |

---

## 6. Struktura danych Firestore

```
crm/
  data/
    contacts/{contactId}
      - firstName, lastName, email, phone, position, role
      - preferredContactMethod, companyId, notes, tags[]
      - ownerId, status
      - createdAt, updatedAt

    companies/{companyId}
      - name, nip, legalEntityType
      - address: { street, city, postalCode, voivodeship, powiat, gmina }
      - totalHectares, mainCrops[], farmCount, website
      - notes, tags[], ownerId
      - meteotrackAccountId            // link do farm-management
      - status, createdAt, updatedAt

    deals/{dealId}
      - name, companyId, contactId, pipelineId, stageId
      - value, currency, season
      - expectedCloseDate, stageEnteredAt
      - lineItems[]: { productId, productName, farmName, farmHectares,
                       quantity, quantityUnit, unitPrice, unitCost,
                       discountPercent, totalNet, totalCost, marginNet, sortOrder }
      - ownerId, lostReason, notes, tags[], status
      - createdAt, updatedAt

    products/{productId}
      - name, shortName, description, category, pricingModel
      - basePrice, priceUnit, currency, vatRate
      - costComponents[]: { type, name, costPerUnit, unit, externalPartnerId, notes }
      - totalCostPerUnit, marginPercent
      - tiers[], seasonalAvailability[], applicableCrops[]
      - isActive, sortOrder
      - createdAt, updatedAt

    quotes/{quoteId}
      - quoteNumber, version, dealId, companyId, contactId, ownerId
      - title, season
      - lineItems[]: { ...jak deal + vatRate }
      - subtotalNet, discountType, discountValue, discountAmount
      - totalNet, vatAmount, totalGross
      - validUntil, paymentTerms, notes
      - status, sentAt, viewedAt, acceptedAt, rejectedAt
      - pdfUrl, shareToken, templateId
      - createdAt, updatedAt

    activities/{activityId}
      - type, subject, body
      - contactId, companyId, dealId, quoteId
      - callDuration, callDirection
      - createdBy, assignedTo, dueDate, completedAt
      - source
      - createdAt, updatedAt

    pipelines/{pipelineId}
      - name, description, isDefault
      - stages[]: { id, name, probability, rottingDays, color, sortOrder, type }
      - isActive
      - createdAt, updatedAt

  config                                // Singleton - globalna konfiguracja CRM
    - defaultPipelineId
    - quoteNumberSequence
    - vatRates
    - defaultPaymentTerms
```

### Indeksy Firestore (wymagane)

```json
{
  "indexes": [
    { "collectionGroup": "contacts", "fields": [
      { "fieldPath": "ownerId", "order": "ASCENDING" },
      { "fieldPath": "status", "order": "ASCENDING" },
      { "fieldPath": "updatedAt", "order": "DESCENDING" }
    ]},
    { "collectionGroup": "companies", "fields": [
      { "fieldPath": "ownerId", "order": "ASCENDING" },
      { "fieldPath": "status", "order": "ASCENDING" },
      { "fieldPath": "name", "order": "ASCENDING" }
    ]},
    { "collectionGroup": "deals", "fields": [
      { "fieldPath": "pipelineId", "order": "ASCENDING" },
      { "fieldPath": "stageId", "order": "ASCENDING" },
      { "fieldPath": "status", "order": "ASCENDING" }
    ]},
    { "collectionGroup": "deals", "fields": [
      { "fieldPath": "ownerId", "order": "ASCENDING" },
      { "fieldPath": "status", "order": "ASCENDING" },
      { "fieldPath": "expectedCloseDate", "order": "ASCENDING" }
    ]},
    { "collectionGroup": "deals", "fields": [
      { "fieldPath": "companyId", "order": "ASCENDING" },
      { "fieldPath": "status", "order": "ASCENDING" }
    ]},
    { "collectionGroup": "quotes", "fields": [
      { "fieldPath": "dealId", "order": "ASCENDING" },
      { "fieldPath": "version", "order": "DESCENDING" }
    ]},
    { "collectionGroup": "quotes", "fields": [
      { "fieldPath": "ownerId", "order": "ASCENDING" },
      { "fieldPath": "status", "order": "ASCENDING" },
      { "fieldPath": "createdAt", "order": "DESCENDING" }
    ]},
    { "collectionGroup": "activities", "fields": [
      { "fieldPath": "dealId", "order": "ASCENDING" },
      { "fieldPath": "createdAt", "order": "DESCENDING" }
    ]},
    { "collectionGroup": "activities", "fields": [
      { "fieldPath": "companyId", "order": "ASCENDING" },
      { "fieldPath": "createdAt", "order": "DESCENDING" }
    ]},
    { "collectionGroup": "activities", "fields": [
      { "fieldPath": "contactId", "order": "ASCENDING" },
      { "fieldPath": "createdAt", "order": "DESCENDING" }
    ]}
  ]
}
```

---

## 7. Dependency Injection

Kontekst CRM uzywa **tsyringe** z per-request child containers. Kazde wywolanie Cloud Function tworzy nowy child container z wstrzyknietymi zalezosciami:

- `ContactRepository` -> `FirestoreContactRepository`
- `CompanyRepository` -> `FirestoreCompanyRepository`
- `DealRepository` -> `FirestoreDealRepository`
- `QuoteRepository` -> `FirestoreQuoteRepository`
- `CrmProductRepository` -> `FirestoreCrmProductRepository`
- `ActivityRepository` -> `FirestoreActivityRepository`
- `PipelineRepository` -> `FirestorePipelineRepository`
- `EventPublisher` -> `FirestoreEventPublisher` (jeszcze nie podlaczony - patrz sekcja 10)

---

## 8. Punkty integracji z innymi kontekstami

### 8.1 CRM -> farm-management

| Pole | Mechanizm | Opis |
|------|-----------|------|
| `Company.meteotrackAccountId` | Referencja ID | Link firmy CRM do konta w farm-management |
| | | Pozwala na: wyswietlanie pol klienta, kalkulacje cen per-hectare |

### 8.2 CRM -> billing (przyszle)

| Event | Reakcja | Status |
|-------|---------|--------|
| `crm.deal.won` | Utworzenie zamowienia w billing | Niezaimplementowane |
| `crm.quote.accepted` | Wyzwalacz procesu fakturowania | Niezaimplementowane |

### 8.3 Inbound: farm-management -> CRM (przyszle)

| Event zrodlowy | Reakcja w CRM | Status |
|----------------|---------------|--------|
| `farm.created` | Aktualizacja `Company.farmCount` | Niezaimplementowane |
| `field.created` | Aktualizacja `Company.totalHectares` | Niezaimplementowane |

### 8.4 CRM -> notifications (przyszle)

| Event | Kanal | Status |
|-------|-------|--------|
| `crm.quote.sent` | Email do klienta z linkiem do oferty | Niezaimplementowane |
| `crm.quote.viewed` | Google Chat webhook do opiekuna | Niezaimplementowane |
| `crm.deal.stage_moved` | Google Chat webhook do zespolu | Niezaimplementowane |

### 8.5 CRM -> web (multi-view dashboard)

| Element | Mechanizm | Opis |
|---------|-----------|------|
| Opiekun view navigation | ViewConfig + NAV_OPIEKUN | CRM routes dostepne przez widok Opiekun w ViewSwitcher |
| Account Switcher | ImpersonationProvider | Podglad konta klienta z perspektywy CRM |
| Staff auth guard | requireStaffCrm() | Wszystkie CRM endpoints wymagaja email @getmeteotrack.com |

---

## 9. Model bezpieczenstwa

### 9.1 Autentykacja

- Wszystkie endpointy (oprocz `getQuoteByToken`) wymagaja Firebase Auth token
- Token weryfikowany w middleware Cloud Functions
- Uzytkownik musi miec email z domeny `@getmeteotrack.com` (staff-only)

### 9.2 Autoryzacja

| Operacja | Wymaganie |
|----------|-----------|
| CRUD na kontaktach/firmach/dealach | Zalogowany pracownik Meteotrack |
| Podglad oferty przez token | Publiczny (shareToken w URL) |
| Dashboard stats | Zalogowany pracownik Meteotrack |
| Konfiguracja pipeline'ow | Zalogowany pracownik Meteotrack (docelowo: admin only) |

### 9.3 Firestore Security Rules

```
// crm/data/** - tylko staff z @getmeteotrack.com
match /crm/data/{document=**} {
  allow read, write: if request.auth != null
    && request.auth.token.email.matches('.*@getmeteotrack\\.com');
}

// Quote public view - przez Cloud Function (nie bezposrednio z klienta)
// getQuoteByToken waliduje shareToken po stronie serwera
```

### 9.4 Uwagi dot. bezpieczenstwa

- `shareToken` generowany jako UUID v4 - uniemozliwia zgadywanie
- Brak rate-limitingu na endpoincie publicznym `getQuoteByToken` (do dodania)
- Brak audit logu operacji CRM (do dodania - integracja z Activity automatyczna)

---

## 10. Znane luki i TODO

### 10.1 Krytyczne

| # | Luka | Wplyw | Priorytet |
|---|------|-------|-----------|
| 1 | **Event publishing NIE PODLACZONY** - `FirestoreEventPublisher` zaimplementowany, ale nie wywolywany w command handlerach | Brak reaktywnosci, brak integracji miedzy kontekstami | P0 |
| 2 | **CRM nieobecny w `ddd-architecture.md`** | Brak formalnej dokumentacji architektonicznej | P0 |
| 3 | **Dashboard query skanuje WSZYSTKIE deale** | Nie skalowalne - degradacja przy rosnacym zbiorze danych | P1 |

### 10.2 Funkcjonalne

| # | Luka | Opis | Priorytet |
|---|------|------|-----------|
| 4 | **Generowanie PDF odlozone** | `pdfUrl` zawsze = `'pending'`, brak generatora PDF | P1 |
| 5 | **Wersjonowanie ofert niezaimplementowane** | Zawsze `version = 1`, brak tworzenia nowych wersji | P1 |
| 6 | **Brak powiadomien email** | Oferty nie sa wysylane emailem, brak notyfikacji o eventach | P1 |
| 7 | **Seasonal auto-close niezaimplementowany** | Deale w `seasonal_hold` nie sa automatycznie wznawiane/zamykane | P2 |
| 8 | **Brak operacji bulk** | Nie mozna masowo przenosic dealow, archiwizowac kontaktow etc. | P2 |
| 9 | **Wyszukiwanie tekstowe** | Brak full-text search - problemy z wydajnoscia dla duzych zbiorow | P2 |
| 10 | **Brak rate-limitingu** | Publiczny endpoint `getQuoteByToken` bez ochrony | P2 |

### 10.3 Techniczne TODO

- [ ] Podlaczyc `FirestoreEventPublisher` we wszystkich command handlerach
- [ ] Dodac CRM do `ddd-architecture.md` (bounded context map)
- [ ] Zaimplementowac generowanie PDF ofert (Cloud Function + Puppeteer lub gotowa biblioteka)
- [ ] Zaimplementowac wersjonowanie ofert (kopiowanie + `markSuperseded()` na starej)
- [ ] Dodac integracje email (SendGrid) dla wyslanych ofert
- [ ] Zaimplementowac Google Chat webhooks dla eventow sprzedazowych
- [ ] Dodac scheduled function do auto-close/reopen sezonowych dealow
- [ ] Zoptymalizowac dashboard query (pre-aggregowane statystyki w osobnym dokumencie)
- [ ] Dodac full-text search (Algolia lub Typesense) dla kontaktow/firm
- [ ] Dodac bulk operations (archiwizacja, przenoszenie, tagowanie)
- [ ] Dodac rate limiting na publicznym endpoincie quote view
- [ ] Dodac audit log (automatyczne Activity z source='system' przy kazdej mutacji)

---

## 11. Status implementacji

### 11.1 Podsumowanie

| Warstwa | Status | Uwagi |
|---------|--------|-------|
| Domain model (aggregates, VO, events) | DONE | 7 aggregate roots, pelen model |
| Command handlers | DONE | 31 komend zaimplementowanych |
| Query handlers | DONE | 15 queries zaimplementowanych |
| Firestore repositories | DONE | Wszystkie 7 repozytoriow |
| Cloud Functions (API) | DONE | 28 endpointow |
| DI (tsyringe) | DONE | Per-request child containers |
| Testy jednostkowe | DONE | 7 suiteow agregatow + fixtures (vitest) |
| Event publishing | NOT WIRED | Kod gotowy, brak wywolan |
| PDF generation | DEFERRED | Stub (`'pending'`) |
| Quote versioning | NOT STARTED | Zawsze v1 |
| Email notifications | NOT STARTED | - |
| Dashboard optimization | NOT STARTED | Skanuje wszystkie deale |
| Full-text search | NOT STARTED | - |
| Bulk operations | NOT STARTED | - |

### 11.2 Pokrycie testami

- 7 suiteow testowych dla agregatow (vitest)
- Fixtures dla danych testowych
- Brak testow integracyjnych z Firestore (emulator)
- Brak testow E2E

### 11.3 Metryki kodu

- **213 plikow .ts** - najwiekszy kontekst w codebase
- **Pakiet**: `@meteotrack/ctx-crm`
- **Framework testowy**: vitest
- **DI**: tsyringe

---

## 12. Zaleznosci

### 12.1 Wewnetrzne (monorepo)

- `@meteotrack/shared-kernel` - branded IDs, typy bazowe
- `@meteotrack/ctx-iam` - autentykacja staff-only (Firebase Auth)

### 12.2 Zewnetrzne

- `firebase-admin` - Firestore, Auth
- `firebase-functions` - Cloud Functions
- `tsyringe` - Dependency Injection
- `vitest` - testy jednostkowe
- `uuid` - generowanie shareToken, ID-kow

---

## 13. Frontend: Nawigacja w widoku Opiekun

Modul CRM jest dostepny przez **widok Opiekun** w systemie multi-view dashboard. Pracownicy z rolami `sales`, `support` lub `admin` moga przelaczac sie na widok Opiekun za pomoca komponentu ViewSwitcher.

### 13.1 Nawigacja Opiekun (z `src/lib/views/nav-configs.ts` -> `NAV_OPIEKUN`)

| Sekcja | Pozycje | Routes |
|--------|---------|--------|
| CRM | Dashboard CRM, Kontakty, Firmy, Transakcje, Oferty | `/crm`, `/crm/contacts`, `/crm/companies`, `/crm/deals`, `/crm/quotes` |
| Produkty i ustawienia | Produkty, Ustawienia CRM | `/crm/products`, `/crm/settings` |

### 13.2 Integracja z Account Switcher

- W widoku Opiekun pracownik moze impersonowac konta klientow za pomoca komponentu AccountSwitcher w TopBar
- Podczas impersonacji: wyswietlany jest zolty (amber) banner informacyjny, dane przlaczaja sie na gospodarstwa/pola klienta, tryb jest read-only
- Backend: `listUsersForStaff` + `getClientAccountForStaff` z kontekstu IAM (`packages/contexts/iam/src/infrastructure/http/staffFunctions.ts`)

### 13.3 Powiazane komponenty

| Komponent | Sciezka |
|-----------|---------|
| ViewSwitcher | `packages/web/src/components/ui/view-switcher.tsx` |
| AccountSwitcher | `packages/web/src/components/ui/account-switcher.tsx` |
| ImpersonationBanner | `packages/web/src/components/layout/impersonation-banner.tsx` |
| Nav config | `packages/web/src/lib/views/nav-configs.ts` (NAV_OPIEKUN) |
