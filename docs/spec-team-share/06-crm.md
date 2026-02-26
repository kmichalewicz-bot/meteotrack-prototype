# #48 Sales CRM - Specyfikacja szczegolowa

> **Status**: DRAFT - DDD v1
> **Priorytet**: P1 - Wewnetrzne narzedzie sprzedazy
> **Zrodlo prawdy**: Ten plik + `master-spec.md` + analiza kodu `@meteotrack/ctx-crm`
> **Bounded Context**: `crm` (`packages/contexts/crm/`)
> **Platforma**: Web only (panel wewnetrzny)
> **Uzytkownicy**: Pracownicy Meteotrack (@getmeteotrack.com) - narzedzie wewnetrzne
> **Powiazane aplikacje**: #48 Sales CRM, #53 Offer Creator, #54 Offer Viewer, #56 Sales Analyzer
> **Powiazane z Communication context (#10)**: #57 Contact Center, #59 Campaign Manager (osobny bounded context, integracja eventowa - sekcje 8.4-8.6)

---

## 1. Zakres modulu

Sales CRM to **wewnetrzne narzedzie sprzedazowe z wbudowana integracja contact center, analityka rozmow AI i kampaniami cold outreach** dla zespolu Meteotrack. Sluzy do zarzadzania calym procesem sprzedazy uslug agronomicznych - od pozyskiwania leadow (cold outreach), przez pierwszy kontakt z rolnikiem/firma, tworzenie ofert i negocjacje, az po zamkniecie deala. Jest to **najwiekszy kontekst w codebase** (213+ plikow .ts).

Modul odpowiada za:

- Zarzadzanie kontaktami i firmami (klientami)
- Prowadzenie pipeline'ow sprzedazowych z konfigurowanymi etapami
- Tworzenie i sledzenie dealow (szans sprzedazowych)
- Generowanie i wysylanie ofert (quoteow) z kalkulacja cen, marzy i VAT
- Katalog produktow CRM z modelami cenowymi i komponentami kosztow
- Rejestrowanie aktywnosci sprzedazowych (rozmowy, emaile, spotkania, wizyty)
- Dashboard z zagregowanymi statystykami sprzedazy
- Lead management i kampanie cold outreach (pozyskiwanie nowych klientow)
- Integracja z Communication Context (rozmowy telefoniczne, WhatsApp, SMS)
- Analityka rozmow sprzedazowych z AI coaching (via AI Service Layer)
- Enrichment agronomiczny kontaktow i firm (dane z farm-management, soil-intelligence)

### Granica odpowiedzialnosci

| Odpowiada CRM (#48) | Odpowiada inny kontekst |
|----------------------|------------------------|
| Kontakty i firmy (lead management) | Konta uzytkownikow platformy (iam #10) |
| Pipeline sprzedazowy i deale | Faktury i platnosci (billing) |
| Oferty (quotes) z cenami | Zamowienia i realizacja uslug |
| Katalog produktow CRM (ceny, marze) | Definicje uslug platformy |
| Aktywnosci sprzedazowe | Powiadomienia systemowe |
| Dashboard sprzedazowy | Analityka uzycia platformy |
| Lead management (cold outreach, konwersja) | Communication context (voice calls, WebRTC, message routing) |
| Analityka rozmow, scoring, coaching tips | Communication context (workflow engine, kampanie) |
| Enrichment danych agronomicznych (cache) | Dane zrodlowe w farm-management, soil-intelligence |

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
  // Communication integration
  communicationPreferences: {
    preferredChannel: 'phone' | 'whatsapp' | 'sms' | 'email';
    bestTimeToCall: string | null;       // np. "morning", "14:00-16:00"
    language: 'pl' | 'en' | 'de' | 'uk';
    doNotCall: boolean;
    doNotSms: boolean;
  };
  lastInteractionAt: Timestamp | null;   // Auto-updated z Communication context
  lastInteractionType: ActivityType | null;
  totalCallsCount: number;               // Denormalizowane dla szybkiego dostepu
  totalCallDurationSeconds: number;
  averageSentimentScore: number | null;   // Running average z AI coaching
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Komendy**:
- `updateDetails()` - aktualizacja danych kontaktu
- `assignToCompany()` - przypisanie do firmy
- `archive()` - archiwizacja kontaktu
- `addTag()` / `removeTag()` - zarzadzanie tagami
- `updateCommunicationPreferences()` - ustawienie preferencji komunikacyjnych (kanal, pora, jezyk, DNC)

**Eventy**: `crm.contact.created`, `crm.contact.updated`, `crm.contact.archived`, `crm.contact.communication_prefs_updated`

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
  // Enrichment agronomiczny (read model projection z innych kontekstow)
  fieldCount: number | null;             // z farm-management context
  totalFieldHectares: number | null;     // z farm-management context
  soilHealthScore: number | null;        // z soil-intelligence context
  lastNdviDate: Timestamp | null;        // z precision-ag context
  activeAlerts: string[];                // aktywne alerty pogodowe/agronomiczne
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
type ActivityType = 'call' | 'email' | 'meeting' | 'visit' | 'note' | 'task' | 'system'
  | 'voice_call' | 'whatsapp' | 'sms_conversation' | 'ai_call';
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
  // Communication integration (auto-populated z Communication context)
  recordingUrl: string | null;           // URL nagrania w GCS
  transcriptUrl: string | null;          // URL transkryptu JSON
  sentimentScore: number | null;         // -1.0 (zlosc) do 1.0 (zadowolenie)
  sentimentLabel: 'positive' | 'neutral' | 'negative' | null;
  aiCoachingNotes: string | null;        // AI-wygenerowane wskazowki coaching
  conversationId: ConversationId | null; // Link do Communication context
  channelType: 'phone' | 'whatsapp' | 'sms' | 'webchat' | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Komendy**:
- `complete()` - oznaczenie jako wykonane
- `assignTo()` - przypisanie do pracownika

---

#### 2.1.8 Lead (Lead sprzedazowy)

Reprezentuje potencjalnego klienta z ograniczonymi danymi (cold outreach). Lead to odrebny byt od Contact - po konwersji Lead tworzy Contact + Company.

```typescript
type LeadPipelineStatus = 'new' | 'contacted' | 'interested' | 'qualified' | 'rejected' | 'converted';
type LeadSource = 'import' | 'manual' | 'referral' | 'inbound' | 'campaign';

interface ConversationRef {
  conversationId: ConversationId;
  date: Timestamp;
  channel: 'phone' | 'whatsapp' | 'sms';
  summary: string;                       // AI-generated summary
}

interface LeadProps {
  phoneNumber: string;                   // E.164 format
  firstName: string | null;              // moze byc nieznane przy cold outreach
  lastName: string | null;
  regionId: string;                      // gmina/powiat
  estimatedHectares: number | null;
  estimatedCropTypes: string[];          // np. ["jablonie", "rzepak"]
  source: LeadSource;
  pipelineStatus: LeadPipelineStatus;
  assignedTo: UserId | null;
  campaignId: CampaignId | null;         // z jakiej kampanii pochodzi
  conversationHistory: ConversationRef[];
  conversionResult: {
    contactId: ContactId | null;
    companyId: CompanyId | null;
    convertedAt: Timestamp | null;
  } | null;
  notes: string;
  tags: string[];
  lastContactedAt: Timestamp | null;
  nextFollowUpAt: Timestamp | null;
  rejectionReason: string | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Komendy**:
- `createLead()` - utworzenie nowego leada (import CSV, reczny, z kampanii)
- `updateLead()` - aktualizacja danych leada
- `qualifyLead()` - kwalifikacja (przejscie do interested/qualified)
- `rejectLead(reason)` - odrzucenie z podaniem powodu
- `convertToContact()` - konwersja Lead -> Contact + Company (tworzy oba obiekty)
- `addConversation(ref)` - dodanie referencji do rozmowy z Communication context
- `scheduleFollowUp(date)` - zaplanowanie follow-up

**Eventy**: `crm.lead.created`, `crm.lead.updated`, `crm.lead.qualified`, `crm.lead.rejected`, `crm.lead.converted`

**Reguly biznesowe**:
- Lead moze byc konwertowany tylko ze statusu `qualified`
- Konwersja tworzy Contact + Company z danymi z leada (copywrite)
- Po konwersji status zmienia sie na `converted` i nie mozna go cofnac
- `doNotCall` check musi byc wykonany przed kazda proba kontaktu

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
| `ConversationRef` | Referencja do rozmowy w Communication context | `{ conversationId, date, channel, summary }` |
| `LeadPipelineStatus` | Status leada w procesie cold outreach | `'new'`, `'contacted'`, `'qualified'`, `'converted'` |
| `CommunicationPreferences` | Preferencje komunikacyjne kontaktu | `{ preferredChannel, bestTimeToCall, doNotCall }` |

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
| C32 | CreateLead | Lead | Utworzenie nowego leada (import lub reczny) |
| C33 | UpdateLead | Lead | Aktualizacja danych leada |
| C34 | QualifyLead | Lead | Kwalifikacja leada (→interested/qualified) |
| C35 | RejectLead | Lead | Odrzucenie leada (z powodem) |
| C36 | ConvertLeadToContact | Lead | Konwersja Lead→Contact+Company |
| C37 | RecordCallActivity | Activity | Auto-tworzenie aktywnosci z eventu Communication context |
| C38 | UpdateContactCommunicationPrefs | Contact | Ustawienie preferencji komunikacyjnych |
| C39 | EnrichCompanyAgriProfile | Company | Aktualizacja danych agro z farm-management events |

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
| Q16 | ListLeads | Lista leadow z filtrowaniem (region, status, kampania, source) |
| Q17 | GetLead | Szczegoly leada z historia konwersacji |
| Q18 | GetContactInteractionTimeline | Pelna historia interakcji (rozmowy, WhatsApp, email, spotkania) |
| Q19 | GetCallAnalytics | Trendy sentymentu, coaching tips, scoring per kontakt/deal |
| Q20 | GetSalesTeamPerformance | Metryki per agent (rozmowy, konwersja, avg sentiment, coaching score) |
| Q21 | GetAgriEnrichedCompany | Firma wzbogacona o dane pol/gleby/NDVI/pogody |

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

### 4.9 Leads (7 endpointow)

```
POST /api/crm/leads/create            -> CreateLead
POST /api/crm/leads/update            -> UpdateLead
POST /api/crm/leads/qualify           -> QualifyLead
POST /api/crm/leads/reject            -> RejectLead
POST /api/crm/leads/convert           -> ConvertLeadToContact
POST /api/crm/leads/list              -> ListLeads
POST /api/crm/leads/get               -> GetLead
```

### 4.10 Communication Integration (1 endpoint)

```
POST /api/crm/contacts/updateCommunicationPrefs -> UpdateContactCommunicationPrefs
```

**Lacznie**: 36 Cloud Function endpoints (28 istniejacych + 8 nowych)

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
| `crm.lead.created` | Lead | Nowy lead | Campaign tracking, analytics |
| `crm.lead.updated` | Lead | Aktualizacja leada | Activity log |
| `crm.lead.qualified` | Lead | Lead zakwalifikowany | Communication (trigger follow-up), analytics |
| `crm.lead.rejected` | Lead | Lead odrzucony | Campaign analytics, feedback loop |
| `crm.lead.converted` | Lead | Lead skonwertowany do Contact+Company | Communication (welcome sequence), analytics |
| `crm.contact.communication_prefs_updated` | Contact | Zmiana preferencji komunikacyjnych | Communication (update routing rules) |
| `crm.activity.call_recorded` | Activity | Aktywnosc rozmowy zarejestrowana | Analytics, AI coaching request |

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

    leads/{leadId}
      - phoneNumber, firstName, lastName
      - regionId, estimatedHectares, estimatedCropTypes[]
      - source, pipelineStatus, assignedTo, campaignId
      - conversationHistory[]: { conversationId, date, channel, summary }
      - conversionResult: { contactId, companyId, convertedAt } | null
      - notes, tags[], lastContactedAt, nextFollowUpAt, rejectionReason
      - createdAt, updatedAt

    // ROZSZERZENIA istniejacych kolekcji:
    contacts/{contactId}
      + communicationPreferences: { preferredChannel, bestTimeToCall, language, doNotCall, doNotSms }
      + lastInteractionAt, lastInteractionType
      + totalCallsCount, totalCallDurationSeconds, averageSentimentScore

    companies/{companyId}
      + fieldCount, totalFieldHectares, soilHealthScore, lastNdviDate, activeAlerts[]

    activities/{activityId}
      + recordingUrl, transcriptUrl, sentimentScore, sentimentLabel
      + aiCoachingNotes, conversationId, channelType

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
    ]},
    { "collectionGroup": "leads", "fields": [
      { "fieldPath": "pipelineStatus", "order": "ASCENDING" },
      { "fieldPath": "regionId", "order": "ASCENDING" },
      { "fieldPath": "createdAt", "order": "DESCENDING" }
    ]},
    { "collectionGroup": "leads", "fields": [
      { "fieldPath": "assignedTo", "order": "ASCENDING" },
      { "fieldPath": "pipelineStatus", "order": "ASCENDING" },
      { "fieldPath": "nextFollowUpAt", "order": "ASCENDING" }
    ]},
    { "collectionGroup": "leads", "fields": [
      { "fieldPath": "campaignId", "order": "ASCENDING" },
      { "fieldPath": "pipelineStatus", "order": "ASCENDING" }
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
- `LeadRepository` -> `FirestoreLeadRepository`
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

### 8.4 CRM -> communication (dawniej notifications)

> **Implementacja po stronie Communication**: Szczegoly implementacji kanalow (Vonage, SendGrid, WhatsApp) — patrz `08-communication.md`. Ponizej tylko eventy publikowane/konsumowane przez CRM.

| Event | Kanal | Status |
|-------|-------|--------|
| `crm.quote.sent` | Email (SendGrid) do klienta z linkiem do oferty | Niezaimplementowane |
| `crm.quote.viewed` | Google Chat webhook do opiekuna | Niezaimplementowane |
| `crm.deal.stage_moved` | Google Chat webhook do zespolu | Niezaimplementowane |
| `crm.deal.stage_moved` do "Oferta" | Auto-WhatsApp follow-up (Vonage Messages) | Niezaimplementowane |
| `crm.quote.sent` | Zaplanuj follow-up call za 3 dni (Vonage Voice) | Niezaimplementowane |
| `crm.lead.created` (z kampanii) | Dodaj do kolejki outreach (Voice AI Agent) | Niezaimplementowane |
| `crm.contact.communication_prefs_updated` | Aktualizuj routing rules w Communication | Niezaimplementowane |

### 8.5 CRM -> communication: Click-to-Call (synchroniczne)

| Trigger w CRM | Akcja w Communication | Mechanizm | Status |
|---------------|----------------------|-----------|--------|
| Agent klika "Zadzwon" w UI kontaktu | Vonage inicjuje polaczenie + WebRTC | REST API call do Communication context | Niezaimplementowane |
| Agent klika "Zadzwon" na mapie dzialki | Vonage dzwoni do wlasciciela dzialki | REST API call z plotId -> lookup kontaktu | Niezaimplementowane |
| Agent klika "WhatsApp" w UI | Vonage Messages otwiera konwersacje WhatsApp | REST API call | Niezaimplementowane |

### 8.6 Inbound: communication -> CRM

| Event z Communication | Reakcja w CRM | Status |
|----------------------|---------------|--------|
| `communication.call.completed` | Twórz Activity (type: voice_call) z recordingUrl, duration, direction | Niezaimplementowane |
| `communication.call.transcribed` | Aktualizuj Activity: transcriptUrl, sentimentScore, sentimentLabel | Niezaimplementowane |
| `communication.call.ai_coaching_ready` | Aktualizuj Activity: aiCoachingNotes | Niezaimplementowane |
| `communication.whatsapp.received` | Twórz Activity (type: whatsapp) z trescia wiadomosci | Niezaimplementowane |
| `communication.sms.received` | Twórz Activity (type: sms_conversation) | Niezaimplementowane |
| `communication.campaign.contact_reached` | Aktualizuj Lead/Contact: lastInteractionAt, dodaj ConversationRef | Niezaimplementowane |
| `communication.campaign.completed` | Aktualizuj statystyki kampanii w CRM dashboard | Niezaimplementowane |

### 8.7 CRM -> web (multi-view dashboard)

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

### 10.1 P0 - Blokuje integracje z Communication Context

| # | Luka | Wplyw | Status |
|---|------|-------|--------|
| 1 | **Event publishing NIE PODLACZONY** - `FirestoreEventPublisher` zaimplementowany, ale nie wywolywany w command handlerach | Brak reaktywnosci, brak integracji CRM <-> Communication. Blokuje WSZYSTKIE eventy domenowe | NOT WIRED |
| 2 | **CRM nieobecny w `ddd-architecture.md`** | Brak formalnej dokumentacji architektonicznej | DODANO w master-spec sekcja 21 (luty 2026), trzeba zsynchronizowac z plikiem `ddd-architecture.md` |
| 3 | **Lead aggregate niezaimplementowany** | Brak cold outreach, brak kampanii, brak konwersji Lead->Contact | ZASPECYFIKOWANY (sekcja 2.1.8), do implementacji |
| 4 | **Nowe pola Contact/Company/Activity** | Brak communicationPreferences, sentiment, enrichment agro | ZASPECYFIKOWANE (sekcja 2), backward-compatible nullable fields, do implementacji |
| 5 | **Integracja eventowa CRM <-> Communication** | Brak dwukierunkowej komunikacji miedzy kontekstami | ZASPECYFIKOWANA (sekcje 8.4-8.6), wymaga Phase 1 (event publishing) |

### 10.2 P1 - Funkcjonalne

| # | Luka | Opis | Status |
|---|------|------|--------|
| 6 | **Dashboard query skanuje WSZYSTKIE deale** | Nie skalowalne - degradacja przy rosnacym zbiorze danych | NOT STARTED |
| 7 | **Generowanie PDF odlozone** | `pdfUrl` zawsze = `'pending'`, brak generatora PDF | DEFERRED |
| 8 | **Wersjonowanie ofert niezaimplementowane** | Zawsze `version = 1`, brak tworzenia nowych wersji | NOT STARTED |
| 9 | **Brak powiadomien email** | Oferty nie sa wysylane emailem, brak notyfikacji o eventach. Teraz via SendGrid przez Communication context | NOT STARTED |
| 10 | **Brak Agronomist Cockpit UI** | Panel agenta z Context Cards, Smart Dialer, Unified Timeline | ZASPECYFIKOWANY (sekcja 14.1), wymaga Communication context |

### 10.3 P2 - Techniczne

| # | Luka | Opis | Status |
|---|------|------|--------|
| 11 | **Seasonal auto-close** | Deale w `seasonal_hold` nie sa automatycznie wznawiane/zamykane | NOT STARTED |
| 12 | **Brak operacji bulk** | Nie mozna masowo przenosic dealow, archiwizowac kontaktow | NOT STARTED |
| 13 | **Wyszukiwanie tekstowe** | Brak full-text search dla kontaktow/firm/leadow | NOT STARTED |
| 14 | **Brak rate-limitingu** | Publiczny endpoint `getQuoteByToken` bez ochrony | NOT STARTED |

### 10.4 Techniczne TODO (checklist)

**Phase 1 - Event Foundation (blokuje Communication):**
- [ ] Podlaczyc `FirestoreEventPublisher` we wszystkich command handlerach (istniejace 31 komend)
- [ ] Zsynchronizowac CRM w `ddd-architecture.md` z master-spec sekcja 21
- [ ] Dodac nowe branded IDs do shared-kernel: `LeadId`, `ConversationId`, `CampaignId`

**Phase 2 - Lead Aggregate + rozszerzenia modelu:**
- [ ] Zaimplementowac Lead aggregate root (sekcja 2.1.8)
- [ ] Dodac `FirestoreLeadRepository`
- [ ] Rozszerzyc Contact o `communicationPreferences` (backward-compatible nullable)
- [ ] Rozszerzyc Company o pola enrichmentu agro (backward-compatible nullable)
- [ ] Rozszerzyc Activity o pola komunikacyjne (recording, transcript, sentiment)
- [ ] Dodac 8 nowych Cloud Function endpointow (sekcja 4.9, 4.10)
- [ ] Dodac komendy C32-C39 i queries Q16-Q21

**Phase 3 - Integracja Communication (wymaga ctx-communication):**
- [x] Zaimplementowac Click-to-Call sync API (sekcja 8.5) — Phase 3
- [x] Zaimplementowac handlery eventow inbound z Communication (sekcja 8.6) — Phase 3 (bridge trigger)
- [x] Auto-tworzenie Activity z `communication.call.completed` — Phase 3
- [x] Update Activity z `communication.call.transcribed` (transcript + sentiment) — Phase 3

**Phase 4 - UI + AI Coaching:**
- [ ] Agronomist Cockpit: Context Cards z danymi CRM + agro — patrz `08-communication.md`
- [ ] Agronomist Cockpit: Unified Timeline — patrz `08-communication.md`
- [ ] Agronomist Cockpit: Smart Dialer — patrz `08-communication.md`
- [ ] AI Coaching overlay z real-time tips — patrz `08-communication.md`
- [x] Sales analytics dashboard z metryki rozmow i sentymentu — Phase 4

**Istniejace TODO (niezalezne od Communication):**
- [ ] Zaimplementowac generowanie PDF ofert (Cloud Function + Puppeteer lub gotowa biblioteka)
- [ ] Zaimplementowac wersjonowanie ofert (kopiowanie + `markSuperseded()` na starej)
- [ ] Zaimplementowac Google Chat webhooks dla eventow sprzedazowych
- [ ] Dodac scheduled function do auto-close/reopen sezonowych dealow
- [ ] Zoptymalizowac dashboard query (pre-agregowane statystyki w osobnym dokumencie)
- [ ] Dodac full-text search (Algolia lub Typesense) dla kontaktow/firm/leadow
- [ ] Dodac bulk operations (archiwizacja, przenoszenie, tagowanie)
- [ ] Dodac rate limiting na publicznym endpoincie quote view
- [ ] Dodac audit log (automatyczne Activity z source='system' przy kazdej mutacji)

---

## 11. Status implementacji

### 11.1 Podsumowanie

| Warstwa | Status | Uwagi |
|---------|--------|-------|
| **Istniejace (7 agregatow)** | | |
| Domain model (aggregates, VO, events) | DONE | 7 aggregate roots, pelen model |
| Command handlers | DONE | 31 komend zaimplementowanych |
| Query handlers | DONE | 15 queries zaimplementowanych |
| Firestore repositories | DONE | Wszystkie 7 repozytoriow |
| Cloud Functions (API) | DONE | 28 endpointow |
| DI (tsyringe) | DONE | Per-request child containers |
| Testy jednostkowe | DONE | 7 suiteow agregatow + fixtures (vitest) |
| Event publishing | NOT WIRED | Kod gotowy, brak wywolan - **P0 blocker** |
| **Nowe (luty 2026 - zaspecyfikowane)** | | |
| Lead aggregate | SPECIFIED | Sekcja 2.1.8 - do implementacji |
| Rozszerzenia Contact/Company/Activity | SPECIFIED | Sekcje 2.1.1, 2.1.2, 2.1.7 - nullable fields |
| Komendy C32-C39 | SPECIFIED | 8 nowych komend - do implementacji |
| Queries Q16-Q21 | SPECIFIED | 6 nowych queries - do implementacji |
| Endpointy leads + communication | SPECIFIED | 8 nowych endpointow (sekcje 4.9, 4.10) |
| Integracja CRM <-> Communication | SPECIFIED | Sekcje 8.4-8.6, wymaga ctx-communication |
| Agronomist Cockpit UI | SPECIFIED | Sekcja 14 - wymaga Communication context |
| **Istniejace TODO** | | |
| PDF generation | DEFERRED | Stub (`'pending'`) |
| Quote versioning | NOT STARTED | Zawsze v1 |
| Email notifications | NOT STARTED | Teraz via Communication context (SendGrid) |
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

- `@meteotrack/shared-kernel` - branded IDs (ContactId, CompanyId, DealId, LeadId, ConversationId, CampaignId), typy bazowe
- `@meteotrack/ctx-iam` - autentykacja staff-only (Firebase Auth)
- `@meteotrack/ctx-communication` - **(NOWY, planowany)** bidirectionalna integracja eventowa (sekcje 8.4-8.6)
- `@meteotrack/ai-service-layer` - **(NOWY, planowany)** LLM Gateway, RAG Engine, STT/TTS (master-spec sekcja 16.K-bis)

### 12.2 Zewnetrzne (istniejace)

- `firebase-admin` - Firestore, Auth
- `firebase-functions` - Cloud Functions
- `tsyringe` - Dependency Injection
- `vitest` - testy jednostkowe
- `uuid` - generowanie shareToken, ID-kow

### 12.3 Zewnetrzne (planowane - via Communication context / AI Service Layer)

> CRM nie importuje bezposrednio ponizszych paczek. Korzysta z nich posrednio przez porty w Communication context i AI Service Layer.

| Technologia | Paczka/API | Uzycie w CRM (posrednie) |
|-------------|-----------|--------------------------|
| Vonage Voice API | via `@meteotrack/ctx-communication` | Click-to-Call, nagrywanie rozmow |
| Vonage Messages API | via `@meteotrack/ctx-communication` | WhatsApp/SMS follow-upy po zmianach stage'a |
| Deepgram Nova-2 | via `@meteotrack/ai-service-layer` | Transkrypcja rozmow -> Activity.transcriptUrl |
| ElevenLabs Turbo v2.5 | via `@meteotrack/ai-service-layer` | AI Voice Agent dla cold outreach |
| Claude API (Anthropic) | via `@meteotrack/ai-service-layer` | AI coaching tips, sentiment analysis |
| SendGrid | via `@meteotrack/ctx-communication` | Email ofert i notyfikacji |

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

---

## 14. Architektura integracji z Communication Context

> **Wizja**: "Context-Driven Communication" - kazda rozmowa i wiadomosc jest automatycznie powiazana z kontekstem agronomicznym (pole uprawne, badanie gleby, indeks NDVI, prognoza pogody).

**Pelna specyfikacja przeniesiona do `08-communication.md`** — w tym:

| Sekcja w 08-communication.md | Opis |
|-------------------------------|------|
| Agronomist Cockpit (Panel Agenta) | Smart Dialer, Context Cards, Unified Timeline, AI Coaching Overlay |
| Real-Time Voice Pipeline | Vonage → Deepgram → Claude → ElevenLabs (<1000ms) |
| AI Coaching podczas rozmowy | Sentiment, compliance, RAG, upselling, objection handling |
| Cold Outreach Flow | AI Voice Agent, lead enrichment, RODO/EU AI Act compliance |
| Context-Driven Communication | Cross-context data enrichment (gleba, NDVI, pogoda, historia) |
| Workflow Builder | No-code campaign automation, trigger/action/condition engine |

**Rola CRM w integracji:**
- CRM dostarcza dane kontekstowe (kontakty, firmy, leady, produkty, deale)
- CRM konsumuje eventy z Communication (call.completed, call.transcribed, campaign.contact_reached)
- CRM przechowuje wyniki w Activity (recordingUrl, transcriptUrl, sentimentScore, aiCoachingNotes)
- CRM odpowiada za compliance danych: `doNotCall`, `communicationPreferences`

---

## 15. Moduly AI Agronoma (DO OSOBNEJ DYSKUSJI)

> Przeniesione do `08-communication.md` sekcja "AI Agronomist". Status: OCZEKUJE NA DYSKUSJE — decyzja architektoniczna: `@meteotrack/ctx-advisory` vs AI Service Layer vs Copilot.

---

## 16. Analiza kosztow operacyjnych (OpEx)

> Przeniesione do `08-communication.md` sekcja "Analiza kosztow operacyjnych". Zawiera koszty Vonage, AI per minute, strategie optymalizacji i ROI business case.
