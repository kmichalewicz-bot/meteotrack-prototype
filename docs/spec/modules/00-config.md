# #00 Config - Specyfikacja szczegolowa

> **Status**: DRAFT -> DDD v1 (architektura heksagonalna)
> **Priorytet**: P0 - Cross-cutting, wymagany przez wszystkie moduly
> **Zrodlo prawdy**: Ten plik + `master-spec.md`
> **Bounded Context**: `config` (`packages/contexts/config/`) — kontekst przekrojowy (cross-cutting), nie wymieniony w `ddd-architecture.md` jako osobny context
> **Pakiet**: `@meteotrack/ctx-config` (19 plikow .ts)
> **Region**: `europe-west1`
> **Platforma**: Web + Mobile (iOS/Android) — konsumenci odczytow; Staff panel — zapisy

---

## 1. Zakres modulu

Config to **przekrojowy bounded context** odpowiedzialny za zarzadzanie dynamiczna konfiguracja platformy Meteotrack. Nie jest kontekstem biznesowym (nie modeluje procesow rolniczych), ale jest **fundamentem dla wszystkich pozostalych modulow**. Odpowiada za:

- Dynamiczne schematy formularzy (formularze rejestracji, onboardingu, profilu, zamowien)
- Tlumaczenia i18n (wielojezycznosc platformy)
- Wersjonowanie zmian w schematach (immutable history)
- Rollback do poprzednich wersji schematow
- Audit logging wszystkich mutacji konfiguracji

### Granica odpowiedzialnosci

| Odpowiada Config (#00) | NIE odpowiada Config (#00) |
|------------------------|---------------------------|
| Definicja pol formularza (typy, walidacje, zaleznosci) | Renderowanie formularzy (frontend) |
| Schematy sekcji i ich widocznosc per user_type | Logika biznesowa formularzy (np. walidacja NIP z GUS) |
| Klucze tlumaczen (label_key, hint_key, error_keys) | Wyswietlanie tlumaczen w UI |
| Wersjonowanie i historia zmian schematow | Polityka dostepu per modul (to RBAC z IAM) |
| Obslugi lokalizacji: pl, en, uk | Dodawanie nowych jezykow (wymaga deploy) |
| Audit log zmian konfiguracji | Audit log operacji biznesowych (to per context) |

### Konsumenci

Wszystkie moduly platformy konsumuja config przez publiczne odczyty:
- **Formularze**: IAM (#10), Onboarding (#12), Farm Management (#28), Marketplace (#64-66)
- **Tlumaczenia**: cala platforma (web, iOS, Android)

---

## 2. Model domenowy

### 2.1 FormSchema Entity (Aggregate Root)

```typescript
// packages/contexts/config/src/domain/entities/FormSchema.ts

type FieldType =
  | 'text' | 'email' | 'phone' | 'number' | 'nip'
  | 'select' | 'multiselect' | 'radio' | 'checkbox' | 'checkbox_group'
  | 'textarea' | 'map' | 'date' | 'file';

interface FormFieldRules {
  visible: boolean;
  required: boolean;
  readonly: boolean;
}

interface FormFieldValidation {
  min?: number;              // minimalna wartosc (number)
  max?: number;              // maksymalna wartosc (number)
  min_length?: number;       // minimalna dlugosc (text)
  max_length?: number;       // maksymalna dlugosc (text)
  pattern?: string;          // regex pattern
  custom_validator?: string; // nazwa custom validatora
  error_key?: string;        // klucz tlumaczenia bledu walidacji
}

interface FormFieldOption {
  value: string;
  label_key: string;
  is_default?: boolean;
  disabled?: boolean;
}

// 12 operatorow warunkowej widocznosci pol
interface FormFieldDependency {
  field: string;
  operator:
    | 'equals' | 'not_equals'
    | 'contains' | 'not_contains'
    | 'in' | 'not_in'
    | 'gt' | 'gte' | 'lt' | 'lte'
    | 'is_empty' | 'is_not_empty';
  value: string | number | boolean | string[];
}

interface FormFieldFeatures {
  gus_lookup?: boolean;              // auto-lookup GUS BIR1 (pole NIP)
  auto_fill_fields?: string[];       // pola do auto-wypelnienia z GUS
  phone_format?: string;             // format numeru telefonu
  file_accept?: string[];            // akceptowane typy plikow
  file_max_size_mb?: number;         // max rozmiar pliku
  map_default_center?: { lat: number; lng: number }; // centrum mapy
  map_default_zoom?: number;         // domyslny zoom mapy
}

interface FormField {
  id: string;
  type: FieldType;
  order: number;
  label_key: string;
  placeholder_key?: string;
  hint_key?: string;
  error_keys?: Record<string, string>;
  rules: FormFieldRules;
  validation?: FormFieldValidation;
  options?: FormFieldOption[];       // dla select, multiselect, radio, checkbox_group
  depends_on?: FormFieldDependency[]; // warunkowa widocznosc
  features?: FormFieldFeatures;
}

interface FormSection {
  id: string;
  order: number;
  title_key: string;
  description_key?: string;
  visibility: string[];              // user_type[] — kto widzi ta sekcje
  fields: FormField[];
}

interface FormSchemaData {
  id: string;
  app_id: string;                    // ID aplikacji Meteotrack (np. '10', '12', '28')
  version: number;                   // auto-inkrementowany
  updated_by: string;                // uid
  updated_at: Timestamp;
  status: 'draft' | 'active' | 'archived';
  sections: FormSection[];
}

interface FormSchemaVersion {
  version: number;
  created_at: Timestamp;
  created_by: string;
  change_summary: string;
  snapshot: FormSchemaData;           // pelna kopia schematu w tej wersji
}
```

### 2.2 I18nLocale Entity

```typescript
// packages/contexts/config/src/domain/entities/I18nLocale.ts

type SupportedLocale = 'pl' | 'en' | 'uk';

type TranslationMap = Record<string, string>;  // klucz -> wartosc

interface I18nLocaleData {
  locale: SupportedLocale;
  name: string;                      // 'Polski' | 'English' | 'Українська'
  is_default: boolean;               // true tylko dla 'pl'
  is_active: boolean;
  coverage: number;                  // procent pokrycia wzgledem PL (PL zawsze 100%)
  updated_at: Timestamp;
  updated_by: string;
  translations: TranslationMap;
}

const SUPPORTED_LOCALES: SupportedLocale[] = ['pl', 'en', 'uk'];
```

### 2.3 Locale Value Object

```typescript
// packages/contexts/config/src/domain/value-objects/Locale.ts

class Locale {
  private constructor(private readonly _value: SupportedLocale) {}

  static create(locale: string): Locale;  // walidacja + factory
  get value(): SupportedLocale;
  get isDefault(): boolean;                // true jesli 'pl'
  equals(other: Locale): boolean;          // porownanie niemutowalne
}
```

**Zasady**:
- Locale jest immutable value object (konstruktor prywatny)
- Fabryka `create()` rzuca blad dla nieobslugiwanych lokalizacji
- Polski (`pl`) jest zawsze domyslna lokalizacja

---

## 3. Warstwa aplikacyjna (Use Cases)

### 3.1 Komendy (mutacje)

#### 3.1.1 UpdateFormSchema

| Pole | Opis |
|------|------|
| **Handler** | `UpdateFormSchemaHandler` |
| **Wejscie** | `uid`, `formId`, `schema` (partial), `changeSummary?`, `ipAddress`, `userAgent` |
| **Walidacja** | Schema musi miec `id`, `app_id` i `sections[]` |
| **Logika** | 1. Pobierz aktywny schemat (lub version=0) |
|  | 2. Inkrementuj wersje (`currentVersion + 1`) |
|  | 3. Zapisz jako aktywny schemat ze statusem `active` |
|  | 4. Zapisz snapshot wersji (immutable history) |
|  | 5. Zapisz audit log |
| **Wyjscie** | `{ version: number }` |
| **Autoryzacja** | Staff admin (user_type=staff AND staff_role=admin) |

#### 3.1.2 RollbackFormSchema

| Pole | Opis |
|------|------|
| **Handler** | `RollbackFormSchemaHandler` |
| **Wejscie** | `uid`, `formId`, `targetVersion`, `ipAddress`, `userAgent` |
| **Walidacja** | Target version musi istniec |
| **Logika** | 1. Pobierz snapshot target version |
|  | 2. Pobierz aktualny numer wersji |
|  | 3. Przywroc snapshot jako **NOWA** wersja (immutable history!) |
|  | 4. Zapisz jako aktywny schemat |
|  | 5. Zapisz nowy snapshot wersji (change_summary: "Rollback to version X") |
|  | 6. Zapisz audit log z from_version, to_version, new_version |
| **Wyjscie** | `{ version: number }` (nowy numer wersji) |
| **Autoryzacja** | Staff admin |

**Wazne**: Rollback NIE nadpisuje historii. Przywrocenie wersji 3 przy aktualnej wersji 7 tworzy wersje 8 z zawartoscia wersji 3. Historia wersji 1-7 pozostaje nienaruszona.

#### 3.1.3 UpdateTranslations

| Pole | Opis |
|------|------|
| **Handler** | `UpdateTranslationsHandler` |
| **Wejscie** | `uid`, `locale` (string), `translations` (key->value map), `ipAddress`, `userAgent` |
| **Walidacja** | Locale musi byc obslugiwany (pl/en/uk) |
| **Logika** | 1. Waliduj locale przez Locale value object |
|  | 2. Pobierz istniejace tlumaczenia |
|  | 3. Merge: nowe nadpisuja stare (shallow merge) |
|  | 4. Oblicz coverage: `(translated_keys / pl_keys) * 100` |
|  | 5. PL coverage zawsze = 100% |
|  | 6. Zapisz pelny dokument lokalizacji |
|  | 7. Zapisz audit log |
| **Wyjscie** | `{ updatedKeys: number, coverage: number }` |
| **Autoryzacja** | Staff admin |

### 3.2 Zapytania (odczyty)

#### 3.2.1 GetFormSchema

| Pole | Opis |
|------|------|
| **Handler** | `GetFormSchemaHandler` |
| **Wejscie** | `formId` (string) |
| **Logika** | Pobierz aktywny schemat dla danego formId |
| **Wyjscie** | `FormSchemaData | null` |
| **Autoryzacja** | Publiczny (brak auth) — konsumowany przez wszystkie klienty |

#### 3.2.2 GetTranslations

| Pole | Opis |
|------|------|
| **Handler** | `GetTranslationsHandler` |
| **Wejscie** | `locale` (string) |
| **Logika** | Waliduj locale -> pobierz dokument z tlumaczeniami |
| **Wyjscie** | `I18nLocaleData | null` |
| **Autoryzacja** | Publiczny (brak auth) |

#### 3.2.3 ExportTranslations

| Pole | Opis |
|------|------|
| **Handler** | `ExportTranslationsHandler` |
| **Wejscie** | `locale` (string) |
| **Logika** | Waliduj locale -> pobierz tlumaczenia -> zwroc do pobrania/synchronizacji |
| **Wyjscie** | `{ locale: string, translations: TranslationMap }` |
| **Autoryzacja** | Staff admin |
| **Blad** | Rzuca `Error` jesli brak tlumaczen dla danej lokalizacji |

---

## 4. Cloud Functions (API)

Wszystkie funkcje sa typu `onCall` (Firebase Callable Functions), region: `europe-west1`.

### 4.1 Funkcje publiczne (bez autoryzacji)

| Funkcja | Parametry | Odpowiedz | Opis |
|---------|-----------|-----------|------|
| `getFormSchema` | `{ form_id: string }` | `FormSchemaData \| null` | Pobierz aktywny schemat formularza |
| `getTranslations` | `{ locale: string }` | `I18nLocaleData \| null` | Pobierz tlumaczenia dla lokalizacji |

### 4.2 Funkcje administracyjne (staff admin)

| Funkcja | Parametry | Odpowiedz | Autoryzacja |
|---------|-----------|-----------|-------------|
| `updateFormSchema` | `{ form_id, schema, change_summary? }` | `{ version: number }` | `user_type=staff` AND `staff_role=admin` |
| `rollbackFormSchema` | `{ form_id, target_version }` | `{ version: number }` | `user_type=staff` AND `staff_role=admin` |
| `updateTranslations` | `{ locale, translations }` | `{ updated_keys, coverage }` | `user_type=staff` AND `staff_role=admin` |
| `exportTranslations` | `{ locale }` | `{ locale, translations }` | `user_type=staff` AND `staff_role=admin` |

### 4.3 Walidacja wejscia

Wszystkie funkcje waliduja parametry wejsciowe i rzucaja `HttpsError`:
- `invalid-argument` — brak wymaganych parametrow lub bledny typ
- `unauthenticated` — brak auth context (dla funkcji chronionych)
- `permission-denied` — brak roli staff admin
- `not-found` — brak danych (np. wersja do rollbacku)

### 4.4 Re-eksport

Wszystkie funkcje sa re-eksportowane przez `packages/contexts/config/src/index.ts` i dostepne przez api-gateway:

```typescript
// index.ts
export { getFormSchema, updateFormSchema, rollbackFormSchema } from './infrastructure/http/formSchemaFunctions';
export { getTranslations, updateTranslations, exportTranslations } from './infrastructure/http/i18nFunctions';
```

---

## 5. Struktura Firestore

```
config/
  forms/
    {formId}/
      active                          <- FormSchemaData (aktualny schemat)
      versions/
        {version}/                    <- FormSchemaVersion (snapshot + metadata)
  i18n/
    {locale}/                         <- 'pl' | 'en' | 'uk'
      translations                    <- I18nLocaleData (pelny dokument z tlumaczeniami)

audit_logs/                           <- wspoldzielona kolekcja audit logow
  {autoId}/                           <- uid, event_type, action, ip_address, user_agent, metadata, created_at
```

### 5.1 Sciezki Firestore — szczegoly

| Sciezka | Typ dokumentu | Opis |
|---------|---------------|------|
| `config/forms/{formId}/active` | `FormSchemaData` | Aktywna wersja schematu formularza |
| `config/forms/{formId}/versions/{version}` | `FormSchemaVersion` | Immutable snapshot danej wersji |
| `config/i18n/{locale}/translations` | `I18nLocaleData` | Pelny zestaw tlumaczen dla lokalizacji |
| `audit_logs/{autoId}` | Audit record | Wspoldzielony z innymi kontekstami |

### 5.2 Audit Log Record

```typescript
{
  uid: string;                         // ID uzytkownika ktory wykonal akcje
  event_type: 'profile_updated';       // typ zdarzenia (staly dla config)
  action: string;                      // 'update_form_schema' | 'rollback_form_schema' | 'update_translations'
  ip_address: string;                  // adres IP z requestu
  user_agent: string;                  // user agent z requestu
  metadata: Record<string, unknown> | null; // dodatkowe dane (form_id, version, locale, etc.)
  created_at: FieldValue.serverTimestamp(); // timestamp serwera
}
```

---

## 6. Architektura heksagonalna (Ports & Adapters)

### 6.1 Porty (driven ports)

```typescript
// FormSchemaRepository
interface FormSchemaRepository {
  getActive(formId: string): Promise<FormSchemaData | null>;
  saveActive(formId: string, schema: FormSchemaData): Promise<void>;
  saveVersion(formId: string, version: FormSchemaVersion): Promise<void>;
  getVersion(formId: string, versionNumber: number): Promise<FormSchemaVersion | null>;
}

// TranslationRepository
interface TranslationRepository {
  getLocale(locale: SupportedLocale): Promise<I18nLocaleData | null>;
  saveLocale(data: I18nLocaleData): Promise<void>;
  getDefaultTranslations(): Promise<TranslationMap>;
}

// ConfigAuditLogger
interface ConfigAuditLogger {
  log(
    uid: string,
    action: string,
    ipAddress: string,
    userAgent: string,
    metadata?: Record<string, unknown>,
  ): Promise<void>;
}
```

### 6.2 Adaptery (infrastructure)

| Port | Adapter | Implementacja |
|------|---------|---------------|
| `FormSchemaRepository` | `FirestoreFormSchemaRepository` | Firestore `config/forms/` |
| `TranslationRepository` | `FirestoreTranslationRepository` | Firestore `config/i18n/` |
| `ConfigAuditLogger` | `FirestoreConfigAuditLogger` | Firestore `audit_logs/` |

### 6.3 Struktura katalogow

```
packages/contexts/config/
  src/
    domain/
      entities/
        FormSchema.ts                  <- typy: FieldType, FormField, FormSection, FormSchemaData, FormSchemaVersion
        I18nLocale.ts                  <- typy: SupportedLocale, I18nLocaleData, SUPPORTED_LOCALES, helpers
      value-objects/
        Locale.ts                      <- immutable value object z factory + walidacja
      ports/
        driven/
          FormSchemaRepository.ts      <- port repozytorium schematow
          TranslationRepository.ts     <- port repozytorium tlumaczen
          AuditLogger.ts               <- port audit loggera
    application/
      commands/
        UpdateFormSchemaHandler.ts     <- aktualizacja schematu + wersjonowanie
        RollbackFormSchemaHandler.ts   <- rollback do poprzedniej wersji
        UpdateTranslationsHandler.ts   <- aktualizacja tlumaczen + coverage
      queries/
        GetFormSchemaHandler.ts        <- pobranie aktywnego schematu
        GetTranslationsHandler.ts      <- pobranie tlumaczen
        ExportTranslationsHandler.ts   <- eksport tlumaczen
    infrastructure/
      http/
        formSchemaFunctions.ts         <- Cloud Functions: getFormSchema, updateFormSchema, rollbackFormSchema
        i18nFunctions.ts               <- Cloud Functions: getTranslations, updateTranslations, exportTranslations
      persistence/
        FirebaseInit.ts                <- inicjalizacja firebase-admin
        FirestoreFormSchemaRepository.ts   <- adapter Firestore dla schematow
        FirestoreTranslationRepository.ts  <- adapter Firestore dla tlumaczen
        FirestoreAuditLogger.ts        <- adapter Firestore dla audit logow
    index.ts                           <- re-eksport wszystkich Cloud Functions
```

---

## 7. Model bezpieczenstwa

### 7.1 Matryca dostepu

| Operacja | Publiczny | Zalogowany | Staff | Staff Admin |
|----------|-----------|------------|-------|-------------|
| `getFormSchema` | TAK | TAK | TAK | TAK |
| `getTranslations` | TAK | TAK | TAK | TAK |
| `updateFormSchema` | - | - | - | TAK |
| `rollbackFormSchema` | - | - | - | TAK |
| `updateTranslations` | - | - | - | TAK |
| `exportTranslations` | - | - | - | TAK |

### 7.2 Mechanizm autoryzacji

Autoryzacja odbywa sie na poziomie Cloud Functions przez dwie funkcje pomocnicze:

```typescript
// Wymagaj zalogowanego uzytkownika
function requireAuth(request): string {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required');
  return request.auth.uid;
}

// Wymagaj staff admin (custom claims z WorkOS)
function requireStaffAdmin(request): string {
  const uid = requireAuth(request);
  const claims = request.auth.token;
  if (claims.user_type !== 'staff' || claims.staff_role !== 'admin') {
    throw new HttpsError('permission-denied', 'Staff admin access required');
  }
  return uid;
}
```

### 7.3 Audit trail

Kazda mutacja konfiguracji jest audytowana z nastepujacymi danymi:
- `uid` — kto wykonal operacje
- `action` — typ akcji (`update_form_schema`, `rollback_form_schema`, `update_translations`)
- `ip_address` — adres IP (z `rawRequest.ip` lub `x-forwarded-for`)
- `user_agent` — user agent klienta
- `metadata` — dodatkowe dane kontekstowe (form_id, version, locale, coverage, itp.)
- `created_at` — timestamp serwera (Firestore `FieldValue.serverTimestamp()`)

### 7.4 Dlaczego odczyty sa publiczne?

Schematy formularzy i tlumaczenia sa konsumowane przez:
- Aplikacje klienckie (web, iOS, Android) jeszcze przed zalogowaniem uzytkownika (np. formularz rejestracji)
- Wszystkie typy uzytkownikow (farmer, advisor, company, partner, staff)
- Nie zawieraja danych wrazliwych — to konfiguracja UI

---

## 8. Zaleznosci

### 8.1 Pakiety

| Zaleznosc | Wersja | Uzycie |
|-----------|--------|--------|
| `@meteotrack/shared-kernel` | workspace | Typy wspoldzielone (branded IDs, Timestamp) |
| `firebase-admin` | ^13.x | Firestore (persistence), FieldValue |
| `firebase-functions` | ^6.x | Cloud Functions v2 (onCall, HttpsError) |

### 8.2 Relacje z innymi kontekstami

| Kontekst | Relacja | Opis |
|----------|---------|------|
| IAM (#10) | Konsument | Formularze rejestracji i logowania |
| Onboarding (#12) | Konsument | Formularze onboardingu (rolnik, doradca, firma, partner) |
| Farm Management (#28) | Konsument | Formularze tworzenia/edycji pol i gospodarstw |
| Shared Kernel | Dostawca typow | Branded IDs, typy timestamp |
| API Gateway | Punkt wejscia | Re-eksport Cloud Functions |
| Audit Logs | Wspoldzielone | Wspolna kolekcja `audit_logs/` |

---

## 9. Status implementacji

### 9.1 Zaimplementowane

| Komponent | Status | Plik |
|-----------|--------|------|
| FormSchema entity (typy) | DONE | `domain/entities/FormSchema.ts` |
| I18nLocale entity (typy + helpers) | DONE | `domain/entities/I18nLocale.ts` |
| Locale value object | DONE | `domain/value-objects/Locale.ts` |
| FormSchemaRepository port | DONE | `domain/ports/driven/FormSchemaRepository.ts` |
| TranslationRepository port | DONE | `domain/ports/driven/TranslationRepository.ts` |
| ConfigAuditLogger port | DONE | `domain/ports/driven/AuditLogger.ts` |
| UpdateFormSchemaHandler | DONE | `application/commands/UpdateFormSchemaHandler.ts` |
| RollbackFormSchemaHandler | DONE | `application/commands/RollbackFormSchemaHandler.ts` |
| UpdateTranslationsHandler | DONE | `application/commands/UpdateTranslationsHandler.ts` |
| GetFormSchemaHandler | DONE | `application/queries/GetFormSchemaHandler.ts` |
| GetTranslationsHandler | DONE | `application/queries/GetTranslationsHandler.ts` |
| ExportTranslationsHandler | DONE | `application/queries/ExportTranslationsHandler.ts` |
| FirestoreFormSchemaRepository | DONE | `infrastructure/persistence/FirestoreFormSchemaRepository.ts` |
| FirestoreTranslationRepository | DONE | `infrastructure/persistence/FirestoreTranslationRepository.ts` |
| FirestoreConfigAuditLogger | DONE | `infrastructure/persistence/FirestoreAuditLogger.ts` |
| Cloud Functions (formSchema) | DONE | `infrastructure/http/formSchemaFunctions.ts` |
| Cloud Functions (i18n) | DONE | `infrastructure/http/i18nFunctions.ts` |
| Re-eksport index | DONE | `index.ts` |

### 9.2 Brakujace / do zrobienia

| Komponent | Priorytet | Opis |
|-----------|-----------|------|
| Testy jednostkowe | P1 | Brak jakichkolwiek testow — potrzebne dla domain, application, infrastructure |
| Testy integracyjne | P1 | Testy Cloud Functions z emulatorami Firebase |
| Firestore Security Rules | P1 | Reguly bezpieczenstwa dla `config/` — obecnie brak |
| Seed data (schematy formularzy) | P1 | Poczatkowe schematy dla rejestracji, onboardingu, profilu |
| Seed data (tlumaczenia PL) | P1 | Bazowe tlumaczenia polskie |
| Tlumaczenia EN | P2 | Angielskie tlumaczenia interfejsu |
| Tlumaczenia UK | P2 | Ukrainskie tlumaczenia interfejsu |
| Walidacja schema depth | P2 | Ograniczenie zaglebienia sekcji/pol (ochrona przed zbyt duzymi dokumentami) |
| Cache warstwa | P3 | CDN/in-memory cache dla odczytow (formularze i tlumaczenia sie rzadko zmieniaja) |
| Admin UI (staff panel) | P3 | Interfejs do zarzadzania schematami i tlumaczeniami |
| Wpis w ddd-architecture.md | P2 | Config nie jest wymieniony w ddd-architecture.md jako osobny bounded context |

---

## 10. Decyzje architektoniczne

### 10.1 Immutable version history

Rollback nie nadpisuje historii wersji. Przywrocenie wersji N tworzy nowa wersje (N_current + 1) z zawartoscia wersji N. Dzieki temu:
- Pelna historia zmian jest zachowana
- Mozna audytowac kto i kiedy cofnal do jakiej wersji
- Nie ma ryzyka utraty danych

### 10.2 Coverage calculation

Pokrycie tlumaczen jest obliczane dynamicznie przy kazdej aktualizacji:
- PL (domyslna) zawsze = 100%
- Inne lokalizacje: `(liczba przetlumaczonych kluczy / liczba kluczy w PL) * 100`
- Wartosc zaokraglona do calkowitej (Math.round)

### 10.3 Publiczne odczyty

Schematy formularzy i tlumaczenia sa publiczne (bez auth), poniewaz:
- Sa potrzebne przed logowaniem (formularz rejestracji)
- Nie zawieraja danych wrazliwych
- Upraszcza to integracje z klientami (brak tokenu auth dla statycznej konfiguracji)

### 10.4 Event type w audit logu

Obecna implementacja uzywa stalego `event_type: 'profile_updated'` dla wszystkich akcji config. To wymaga refaktoryzacji — docelowo powinno byc `event_type: 'config_updated'` z bardziej granularnym `action`.
