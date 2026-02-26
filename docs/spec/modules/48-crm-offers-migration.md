# #48 CRM - Migracja z agro-crm-offers (Handoff)

> **Status**: DO REALIZACJI
> **Źródło**: `https://github.com/Meteotrack/agro-crm-offers` (lokalna kopia: `/Users/iherszt24/dev/agro-crm-offers/`)
> **Kontekst**: Prototyp kolegi (Next.js + SQLite) → integracja z platformą DDD (`packages/contexts/crm/`)
> **UWAGA**: Główna baza produktów jest w HubSpot. Seed z agro-crm-offers może być nadpisany importem z HS.

---

## Przegląd: co przenosimy

| # | Zakres | Priorytet | Pliki do zmiany | Nakład |
|---|--------|-----------|-----------------|--------|
| 1 | Katalog 94 produktów + kategorie/service_types | WYSOKI | CrmProduct entity, seed script, constants | ~2h |
| 2 | Logika kalkulacji per-zona (is_per_ha) | WYSOKI | Quote aggregate helpers, wizard UI | ~2h |
| 3 | QuoteView tracking (analytics) | ŚREDNI | Nowa encja, handler, GetQuoteByToken update | ~1h |
| 4 | Duplikacja + reassignment ofert | ŚREDNI | Nowe command handlers + HTTP endpoints | ~1.5h |
| 5 | Wizard ofert — upgrade do zon | WYSOKI | `quotes/new/page.tsx` — przebudowa | ~3h |
| 6 | PDF generation (@react-pdf/renderer) | ŚREDNI | Nowy plik, nowy endpoint | ~2h |
| 7 | Dashboard CRM — Recharts | NIŻSZY | Nowe komponenty, GetDashboardHandler rozszerzenie | ~2h |

---

## 1. Katalog produktów — enrichment + seed

### 1.1 Obecny stan CrmProduct entity

Plik: `packages/contexts/crm/src/domain/entities/CrmProduct.ts`

Entity **JUŻ MA** następujące pola (nie trzeba dodawać):
- `category: CrmProductCategory` — ale typy trzeba rozszerzyć
- `serviceType: string | null` — jest, ale jako generic string
- `sku: string | null` — jest
- `turnaroundDays: number | null` — jest
- `pricingModel: PricingModel` — ma `per_hectare`, `flat`, `per_unit`, `tiered`, `subscription`
- `vatRate: number` — jest
- `basePrice: number` — jest
- `priceUnit: string` — jest

### 1.2 Co DODAĆ do CrmProduct

Obecne `CrmProductCategory`:
```typescript
type CrmProductCategory = 'monitoring' | 'advisory' | 'input' | 'equipment' | 'bundle' | 'subscription' | 'lab_service';
```

**ZMIENIĆ NA** (mapowanie z agro-crm-offers):
```typescript
type CrmProductCategory =
  | 'soil_analysis'       // Badania glebowe (was: monitoring + lab_service)
  | 'precision_service'   // Skanowanie, VRA, NDVI, JD integracja
  | 'pathogen_analysis'   // Badania patogenów
  | 'consulting'          // Doradztwo, plany nawożenia, DSS
  | 'logistics'           // Dojazd
  | 'soil_supplement'     // Dopłaty za dodatkowe badania
  | 'equipment'           // Sprzęt (zachowany)
  | 'bundle'              // Pakiety (zachowany)
  | 'subscription';       // Subskrypcje (zachowany)
```

**DODAĆ** typed `ServiceType`:
```typescript
type CrmServiceType =
  | 'proby_glebowe'       // Próby glebowe standard (mR, Mehlich)
  | 'proby_sadownicze'    // Próby sadownicze
  | 'proby_ogrodnicze'    // Próby ogrodnicze
  | 'pobor_prob'          // Pobór prób
  | 'integracja_jd'       // Integracja John Deere Operations Center
  | 'skanowanie'          // SoilTrack, Interra®Scan, gamma
  | 'mapy_vra'            // Mapy zmiennego nawożenia/wysiewu
  | 'ndvi'                // Monitoring NDVI
  | 'patogen'             // Verticillium, Phytophthora, nicienie
  | 'doradztwo'           // Plany nawożenia, DSS, doradztwo
  | 'dojazd'              // Transport/dojazd
  | 'doplata_badanie'     // Dopłaty za dodatkowe parametry
  | 'inne';               // Inne (wapno, etc.)
```

Zmienić `serviceType` z `string | null` na `CrmServiceType | null`.

**DODAĆ** pole `isPerHa: boolean` do `CrmProductProps`:
```typescript
readonly isPerHa: boolean; // true = cena * powierzchnia_ha; false = cena stała per szt/strefa
```

Dodać getter + update w `create()` i `updateDetails()`.

### 1.3 Seed script z 94 produktami

**NOWY PLIK**: `packages/contexts/crm/src/infrastructure/persistence/seed-products.ts`

Dane z SQLite DB `/Users/iherszt24/dev/agro-crm-offers/agro-crm.db`:

```sql
-- Wyciąganie pełnego eksportu:
sqlite3 -header -csv /Users/iherszt24/dev/agro-crm-offers/agro-crm.db \
  "SELECT id, name, sku, category, service_type, unit, price_per_unit, vat_rate, turnaround_days, is_per_ha FROM products WHERE is_active = 1"
```

Seed powinien:
1. Sprawdzić czy produkt z danym SKU już istnieje (aby nie nadpisać zmian z HubSpot)
2. Użyć `CrmProduct.create()` factory
3. Zapisać przez `CrmProductRepository.save()`
4. Wyeksportować jako Cloud Function `crmSeedProducts` (jednorazowe, z flagą `--force` do nadpisania)

**WAŻNA UWAGA**: Produkty z HubSpot import → te same SKU mogą przyjść z HS z innymi cenami. Seed jest baseline, HS jest truth.

### 1.4 Constants file

**NOWY PLIK**: `packages/contexts/crm/src/domain/value-objects/product-constants.ts`

```typescript
export const PRODUCT_CATEGORY_LABELS: Record<CrmProductCategory, string> = {
  soil_analysis: 'Badania gleby',
  precision_service: 'Rolnictwo precyzyjne',
  pathogen_analysis: 'Badania patogenów',
  consulting: 'Doradztwo',
  logistics: 'Logistyka',
  soil_supplement: 'Dopłaty do badań',
  equipment: 'Sprzęt',
  bundle: 'Pakiety',
  subscription: 'Subskrypcje',
};

export const SERVICE_TYPE_LABELS: Record<CrmServiceType, string> = {
  proby_glebowe: 'Próby glebowe',
  proby_sadownicze: 'Próby sadownicze',
  proby_ogrodnicze: 'Próby ogrodnicze',
  pobor_prob: 'Pobór prób',
  integracja_jd: 'Integracja John Deere',
  skanowanie: 'Skanowanie pól',
  mapy_vra: 'Mapy VRA',
  ndvi: 'Monitoring NDVI',
  patogen: 'Badania patogenów',
  doradztwo: 'Doradztwo',
  dojazd: 'Dojazd/transport',
  doplata_badanie: 'Dopłata do badania',
  inne: 'Inne',
};

export const DEFAULT_VAT_RATE = 23;
export const DEFAULT_ZONE_SIZE_HA = 4;
export const DEFAULT_VALIDITY_DAYS = 30;
```

---

## 2. Quote — per-zone kalkulacje z is_per_ha

### 2.1 Obecny stan

Plik: `packages/contexts/crm/src/domain/entities/Quote.ts`

Quote **JUŻ MA**:
- `QuoteZoneItemProps` z `products: QuoteZoneProductProps[]`
- `QuoteZoneProductProps` z `quantity`, `unitPrice`, `lineNet`, `lineVat`, `lineGross`
- `QuoteFieldScopeProps` z `zones[]` i `subtotalNet/Vat/Gross`
- `computeFieldScopeSubtotals()` i `computeTotals()` helpers

### 2.2 Co ZMIENIĆ

W `QuoteZoneProductProps` dodać:
```typescript
readonly isPerHa: boolean;         // z produktu — czy mnożyć cenę × areał zony
readonly discountType: 'percentage' | 'fixed' | 'none';  // per-linia (nie tylko per-oferta)
readonly discountValue: number;
readonly discountAmount: number;    // obliczona kwota rabatu
```

Zmienić logikę kalkulacji w `computeFieldScopeSubtotals()`:
```typescript
// Dla is_per_ha=true: lineNet = zoneAreaHa * unitPrice * (1 - discountPercent/100)
// Dla is_per_ha=false: lineNet = quantity * unitPrice * (1 - discountPercent/100)
```

### 2.3 PaymentSchedule validation

Dodać w `setPaymentSchedule()`:
```typescript
const totalPayments = schedule.reduce((s, p) => s + p.amount, 0);
const diff = Math.abs(totalPayments - this.totalGross);
if (diff > 0.01) {
  throw new DomainError('crm.quote.payment_schedule_mismatch',
    'Suma rat musi być równa kwocie brutto oferty');
}
```

---

## 3. QuoteView tracking

### 3.1 Nowa encja

**NOWY PLIK**: `packages/contexts/crm/src/domain/entities/QuoteView.ts`

```typescript
interface QuoteViewProps {
  readonly quoteId: QuoteId;
  readonly viewedAt: Timestamp;
  readonly ipAddress: string | null;
  readonly userAgent: string | null;
  readonly deviceType: 'desktop' | 'mobile' | 'tablet' | null;
  readonly referrer: string | null;
}
```

### 3.2 Repository port

W `packages/contexts/crm/src/domain/ports/driven/index.ts` dodać:
```typescript
export interface QuoteViewRepository {
  save(view: QuoteView): Promise<void>;
  listByQuote(quoteId: QuoteId): Promise<QuoteView[]>;
  countByQuote(quoteId: QuoteId): Promise<number>;
}
```

### 3.3 Persistence

**NOWY PLIK**: `packages/contexts/crm/src/infrastructure/persistence/FirestoreQuoteViewRepository.ts`

Kolekcja: `crm_quote_views` (top-level, nie sub-collection)

### 3.4 Update GetQuoteByTokenHandler

Plik: `packages/contexts/crm/src/application/queries/GetQuoteByTokenHandler.ts`

Dodać `QuoteViewRepository` do constructora. Po `markViewed()` zapisać `QuoteView`:
```typescript
const view = QuoteView.create({
  quoteId: quote.id,
  ipAddress: query.ipAddress ?? null,
  userAgent: query.userAgent ?? null,
  referrer: query.referrer ?? null,
});
await this.quoteViewRepo.save(view);
```

Zmienić `GetQuoteByTokenQuery`:
```typescript
export interface GetQuoteByTokenQuery {
  token: string;
  ipAddress?: string;
  userAgent?: string;
  referrer?: string;
}
```

### 3.5 Nowy query handler

**NOWY PLIK**: `packages/contexts/crm/src/application/queries/ListQuoteViewsHandler.ts`
- Wejście: `quoteId`
- Wyjście: `QuoteView[]`

---

## 4. Duplikacja + reassignment ofert

### 4.1 DuplicateQuoteHandler

**NOWY PLIK**: `packages/contexts/crm/src/application/commands/DuplicateQuoteHandler.ts`

```typescript
interface DuplicateQuoteCommand {
  sourceQuoteId: QuoteId;
  userId: UserId;
}
```

Logika:
1. Pobierz source quote
2. Stwórz nowy `Quote.create()` z tym samym:
   - dealId, companyId, contactId, lineItems, fieldScopes, paymentSchedule
   - title z suffix " (kopia)"
   - Nowe validUntil = now + 30 dni
   - Status = 'draft'
   - ownerId = userId (kto duplikuje)
3. Generuj nowy quoteNumber (następny sekwencyjny)

### 4.2 ReassignQuoteHandler

**NOWY PLIK**: `packages/contexts/crm/src/application/commands/ReassignQuoteHandler.ts`

```typescript
interface ReassignQuoteCommand {
  quoteId: QuoteId;
  newOwnerId: UserId;
}
```

Dodać do Quote entity:
```typescript
reassign(newOwnerId: UserId): void {
  this.props = { ...this.props, ownerId: newOwnerId, updatedAt: createTimestamp() };
  this.addDomainEvent({ ...makeEventBase('crm.quote.reassigned', this.id), newOwnerId });
}
```

### 4.3 HTTP endpoints

W `packages/contexts/crm/src/infrastructure/http/quote/quoteFunctions.ts`:
- `POST /quotes/:id/duplicate` → `DuplicateQuoteHandler`
- `PATCH /quotes/:id/reassign` → `ReassignQuoteHandler`

---

## 5. Wizard ofert — upgrade z zone-level pricing

### 5.1 Obecny stan

Plik: `packages/web/src/app/(dashboard)/crm/quotes/new/page.tsx` (565 linii)

Ma 3 stepy ale:
- Step 2 używa **płaskich lineItems** (nie per-zona)
- Nie ma koncepcji field → zones → products per zone
- Brak CalculationSidebar jako osobnego komponentu
- Brak PaymentScheduleEditor

### 5.2 Co ZMIENIĆ

Przebudować Step 2 na zone-aware:
1. **Wybierz pole** (field) klienta → ładuj zony (4ha domyślne)
2. **Per zona** dodaj produkty z katalogu
3. Produkty z `isPerHa=true` → automatyczny `quantity = zoneAreaHa`
4. Produkty z `isPerHa=false` → `quantity = 1` (stała cena per strefa)
5. Rabaty per-linia (percentage/fixed)

Dodać osobne komponenty (rozbić 565-liniowy plik):
- `components/crm/wizard/WizardStepIndicator.tsx`
- `components/crm/wizard/Step1Client.tsx`
- `components/crm/wizard/Step2ZoneProducts.tsx`
- `components/crm/wizard/Step3Review.tsx`
- `components/crm/wizard/CalculationSidebar.tsx`
- `components/crm/wizard/PaymentScheduleEditor.tsx`

### 5.3 Zustand store

**NOWY PLIK**: `packages/web/src/stores/offer-wizard-store.ts`

```typescript
interface OfferWizardState {
  step: number;
  // Step 1
  dealId: string | null;
  companyId: string;
  contactId: string;
  title: string;
  season: string;
  validUntil: string;
  paymentTerms: string;
  notes: string;
  // Step 2
  fieldId: string | null;
  zones: ZoneDraft[];
  // Step 3
  paymentSchedule: PaymentDraft[];
  discountType: 'percentage' | 'fixed' | 'none';
  discountValue: number;
}

interface ZoneDraft {
  zoneId: string | null;
  zoneName: string;
  zoneAreaHa: number;
  products: ZoneProductDraft[];
}

interface ZoneProductDraft {
  key: string;
  productId: string;
  productName: string;
  serviceType: string | null;
  isPerHa: boolean;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountPercent: number;
  vatRate: number;
}

interface PaymentDraft {
  name: string;
  dueDate: string;
  amount: number;
}
```

### 5.4 CalculationSidebar

Live running totals:
- Per-zone subtotals (netto/VAT/brutto)
- Offer-level discount
- Grand total
- Margin (internal, italic)

---

## 6. PDF generation

### 6.1 Dependencja

Dodać do `packages/web/package.json`:
```json
"@react-pdf/renderer": "^4.3.0"
```

### 6.2 Nowe pliki

- `packages/web/src/lib/pdf/quote-pdf-styles.ts` — style PDF z brandingiem MeteoTrack
- `packages/web/src/lib/pdf/QuotePdfDocument.tsx` — React PDF komponent

### 6.3 Struktura PDF

1. Nagłówek z logo MeteoTrack
2. Dane firmy (nazwa, NIP, adres)
3. Dane kontaktowe (kontakt, email, telefon)
4. Informacje o ofercie (numer, data, ważna do)
5. Tabela produktów per zona:
   - Lp | Produkt | Strefa | Ilość | Jedn. | Cena netto | Rabat | Wartość netto | VAT | Brutto
6. Podsumowanie finansowe (netto, rabat, VAT, brutto)
7. Harmonogram płatności (jeśli jest)
8. Uwagi / warunki
9. Stopka z danymi MeteoTrack

### 6.4 Endpoint

Albo:
- **Option A**: Client-side PDF w przeglądarce (mniej infra, ale wymaga @react-pdf/renderer w bundle)
- **Option B**: Cloud Function endpoint `POST /quotes/:id/pdf` → generuje PDF → uploaduje do Cloud Storage → zwraca URL

Rekomendacja: **Option A** (client-side) — jest prostsze i nie wymaga Storage.

Strona preview już istnieje: `packages/web/src/app/(dashboard)/crm/quotes/[id]/preview/`

---

## 7. Dashboard CRM — Recharts

### 7.1 Obecny stan

Plik: `packages/contexts/crm/src/application/queries/GetDashboardHandler.ts`

Ma tylko: totalOpenDeals, totalOpenValue, wonDealsCount, wonDealsValue, lostDealsCount, dealsByStage.

Frontend: `packages/web/src/app/(dashboard)/crm/analytics/analytics-client.tsx` — ma tylko call analytics (sentiment).

### 7.2 Rozszerzyć GetDashboardHandler o:

```typescript
export interface GetDashboardResult {
  // ... istniejące pola ...
  // NOWE:
  quoteStats: {
    totalQuotes: number;
    draftCount: number;
    sentCount: number;
    acceptedCount: number;
    rejectedCount: number;
    acceptanceRate: number;       // accepted / (accepted + rejected) * 100
    totalAcceptedValue: number;
  };
  topConsultants: Array<{
    userId: string;
    userName: string;
    acceptedQuotes: number;
    totalRevenue: number;
  }>;
  offerTrend: Array<{
    month: string;        // "2026-01"
    created: number;
    accepted: number;
    value: number;
  }>;
  productCategoryBreakdown: Array<{
    category: string;
    count: number;
    revenue: number;
  }>;
}
```

### 7.3 Nowe Recharts komponenty

Dodać do `packages/web/src/components/crm/dashboard/`:

```
OfferTrendChart.tsx       — AreaChart: oferty w czasie (created vs accepted)
ProductCategoryChart.tsx  — BarChart: sprzedaż per kategoria produktów
PipelineChart.tsx         — Horizontal bar: funnel pipeline (stage → count → value)
TopConsultantsTable.tsx   — Tabela rankingowa: konsultant → accepted → revenue
QuoteKpiCards.tsx         — 4 karty: total, acceptance rate, avg value, pending
```

Dependencja: `recharts` — sprawdzić czy jest w `packages/web/package.json`, jeśli nie — dodać.

---

## Pliki do zmiany — pełna mapa

### MODIFY (istniejące pliki)

| Plik | Co zmienić |
|------|-----------|
| `ctx-crm/domain/entities/CrmProduct.ts` | Rozszerzyć `CrmProductCategory`, dodać `CrmServiceType`, dodać `isPerHa` |
| `ctx-crm/domain/entities/Quote.ts` | Per-line discount w `QuoteZoneProductProps`, `isPerHa`, kalkulacja, walidacja payment schedule |
| `ctx-crm/domain/ports/driven/index.ts` | Dodać `QuoteViewRepository` |
| `ctx-crm/application/queries/GetQuoteByTokenHandler.ts` | Dodać `QuoteViewRepository`, IP/UA tracking |
| `ctx-crm/application/queries/GetDashboardHandler.ts` | Rozszerzyć o quoteStats, topConsultants, offerTrend, productCategoryBreakdown |
| `ctx-crm/composition/container.ts` | Zarejestrować nowe handlery i repo |
| `ctx-crm/infrastructure/http/quote/quoteFunctions.ts` | Dodać duplicate + reassign endpoints |
| `ctx-crm/infrastructure/http/index.ts` | Wyeksportować nowe functions |
| `web/src/app/(dashboard)/crm/quotes/new/page.tsx` | Przebudować na zone-aware wizard z komponentami |
| `web/src/app/(dashboard)/crm/analytics/analytics-client.tsx` | Dodać dashboard charts obok call analytics |

### NEW (nowe pliki)

| Plik | Co |
|------|-----|
| `ctx-crm/domain/value-objects/product-constants.ts` | Labele kategorii, service_types, stałe |
| `ctx-crm/domain/entities/QuoteView.ts` | Encja śledzenia wyświetleń oferty |
| `ctx-crm/infrastructure/persistence/FirestoreQuoteViewRepository.ts` | Repo dla QuoteView |
| `ctx-crm/infrastructure/persistence/seed-products.ts` | Seed 94 produktów z agro-crm-offers |
| `ctx-crm/application/commands/DuplicateQuoteHandler.ts` | Duplikacja oferty |
| `ctx-crm/application/commands/ReassignQuoteHandler.ts` | Przeniesienie oferty |
| `ctx-crm/application/queries/ListQuoteViewsHandler.ts` | Lista wyświetleń oferty |
| `web/src/stores/offer-wizard-store.ts` | Zustand store dla wizarda |
| `web/src/components/crm/wizard/WizardStepIndicator.tsx` | Stepper UI |
| `web/src/components/crm/wizard/Step1Client.tsx` | Krok 1: klient/deal |
| `web/src/components/crm/wizard/Step2ZoneProducts.tsx` | Krok 2: produkty per zona |
| `web/src/components/crm/wizard/Step3Review.tsx` | Krok 3: podsumowanie |
| `web/src/components/crm/wizard/CalculationSidebar.tsx` | Live totals sidebar |
| `web/src/components/crm/wizard/PaymentScheduleEditor.tsx` | Edytor rat |
| `web/src/lib/pdf/quote-pdf-styles.ts` | Style PDF |
| `web/src/lib/pdf/QuotePdfDocument.tsx` | Komponent PDF |
| `web/src/components/crm/dashboard/OfferTrendChart.tsx` | Recharts area chart |
| `web/src/components/crm/dashboard/ProductCategoryChart.tsx` | Recharts bar chart |
| `web/src/components/crm/dashboard/PipelineChart.tsx` | Recharts pipeline |
| `web/src/components/crm/dashboard/TopConsultantsTable.tsx` | Tabela konsultantów |
| `web/src/components/crm/dashboard/QuoteKpiCards.tsx` | KPI karty ofert |

### Testy

| Plik | Co |
|------|-----|
| `ctx-crm/__tests__/quote-view.test.ts` | QuoteView entity + handler |
| `ctx-crm/__tests__/duplicate-quote.test.ts` | DuplicateQuoteHandler |
| `ctx-crm/__tests__/zone-calculation.test.ts` | Per-zone kalkulacja z is_per_ha |
| `ctx-crm/__tests__/product-seed.test.ts` | Seed validation |

---

## Dane źródłowe — 94 produkty z SQLite

Baza: `/Users/iherszt24/dev/agro-crm-offers/agro-crm.db`

Eksport:
```bash
sqlite3 -json /Users/iherszt24/dev/agro-crm-offers/agro-crm.db \
  "SELECT id, name, sku, category, description, unit, price_per_unit, vat_rate, service_type, turnaround_days, is_per_ha FROM products WHERE is_active = 1 ORDER BY category, service_type, name"
```

Kategorie (15 kombinacji category + service_type):
```
consulting     | doradztwo          (7 produktów)
logistics      | dojazd             (2 produkty)
pathogen       | patogen            (10 produktów)
precision      | inne               (1 produkt)
precision      | integracja_jd      (3 produkty)
precision      | mapy_vra           (10 produktów)
precision      | ndvi               (2 produkty)
precision      | skanowanie         (4 produkty)
soil_analysis  | (brak)             (1 produkt - testowy)
soil_analysis  | integracja_jd      (2 produkty)
soil_analysis  | pobor_prob         (3 produkty)
soil_analysis  | proby_glebowe      (5 produktów)
soil_analysis  | proby_ogrodnicze   (4 produkty)
soil_analysis  | proby_sadownicze   (5 produktów)
soil_supplement| doplata_badanie    (35 produktów)
```

Jednostki: `ha`, `strefa`, `szt`, `tona`, `próba`

Zakres cen: od 1.0 PLN (ACTIV - symboliczna) do 53,000 PLN (Cyfryzacja JD)

---

## Kolejność wykonania

1. **CrmProduct entity** enrichment (kategorie, serviceType, isPerHa)
2. **product-constants.ts** z labelami
3. **Quote entity** per-zone calculation update
4. **seed-products.ts** — import z SQLite do Firestore
5. **QuoteView** entity + repo + handler
6. **DuplicateQuoteHandler** + **ReassignQuoteHandler**
7. **Wizard UI** rozbicie na komponenty + Zustand store
8. **PDF generation**
9. **Dashboard** Recharts + GetDashboardHandler rozszerzenie
10. **Testy** dla całości

Każdy krok jest niezależny od następnego (można parallelizować 1-6 jako backend, 7-9 jako frontend).

---

## Weryfikacja

```bash
cd packages/contexts/crm && npx tsc --noEmit           # TS czyste
cd packages/contexts/crm && npx vitest run              # Testy przechodzą
cd packages/web && npx tsc --noEmit                     # Web TS czyste
cd packages/web && npm run build                        # Build OK
```
