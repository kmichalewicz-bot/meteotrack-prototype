# Meteotrack - Architektura DDD Heksagonalna (Mono-repo Backend)

> **Dokument**: Specyfikacja architektoniczna v2
> **Poprzednia spec**: `/Users/iherszt24/.claude/plans/fizzy-sniffing-sunbeam.md`
> **Projekt**: `/Users/iherszt24/dev/meteotrack/`
> **Data**: 2025-02-03

---

## 1. Podsumowanie zmian architektonicznych

### Glowna zmiana: z 71 osobnych aplikacji na DDD mono-repo

**BYLO** (v1): 71 aplikacji traktowanych niezaleznie, kazda z wlasnym backendem
**JEST** (v2): 1 backend mono-repo z 11 bounded contexts + 4 aplikacje frontendowe

### Dlaczego ta zmiana?
- **Koszt**: Wspoldzielony backend = mniej duplikacji kodu, wspolne modele, jedna infrastruktura
- **Czas**: Nowa funkcjonalnosc = nowy modul w istniejacym kontekscie, nie nowa aplikacja
- **Spojnosc**: Wspolny shared kernel, eventy, typy = mniej bledow integracyjnych
- **Deployment**: Jeden pipeline CI/CD, multi-codebase Firebase

### Decyzje architektoniczne

**Backend**: Jedno mono-repo, DDD heksagonalna architektura
- Bounded contexty komunikuja sie eventami (PubSub), nie bezposrednimi importami
- Kazdy context jest niezaleznie deployowalny jako Cloud Function

**Frontend**: 4 aplikacje + backend-only integrations
| App | Zrodlo | Moduly | Platforma | Uzytkownicy |
|-----|--------|--------|-----------|-------------|
| **Meteotrack App** | IGNITION + ENGINE | 22 | Web + iOS + Android | Rolnik, Agronom, Doradca |
| **FMS App** | FMS + UPSELL | 20 | Web + iOS + Android | Rolnik, Zespol |
| **Marketplace** | FUEL + MARKETPLACE | 8 | Web + Mobile | Rolnik, Dostawcy, Uslugodawcy |
| **OPS App** | OPS | 16 | Web + Mobile (terenowe) | Staff, Sales, Operations |
| **Integrations** | INTEGRATIONS + KSEF | 6 | Backend-only | Maszyny, systemy zewnetrzne |

**Architektura per bounded context**: Heksagonalna (porty i adaptery)
- Domain layer: encje, value objects, eventy, porty (interfejsy)
- Application layer: command/query handlers (use cases)
- Infrastructure layer: adaptery (Firestore, WorkOS, Twilio, etc.)

**Tech stack** (bez zmian vs v1):
- Backend: GCP + Firebase (Cloud Functions, Firestore, Storage)
- Web: React.js + Next.js (TypeScript)
- Mobile iOS: Swift (natywny)
- Mobile Android: Kotlin (natywny)
- Auth: WorkOS (Magic Link, SSO)
- AI: Claude API (Anthropic)
- Payments: Stripe
- Notifications: Twilio (SendGrid, SMS, Google Chat webhooks)

---

## Bounded Contexts (11)

Mapowanie 71 aplikacji na domeny biznesowe:

### 1. `iam` - Identity & Access Management
Auth, RBAC, sessions, devices, WorkOS integration
- Apps: Auth & Identity System (#10), Account & Farm Manager (#11), Smart Onboarding (#12)
- Istniejacy kod: `packages/functions/src/auth/*`, `packages/shared/src/types/auth.ts`

### 2. `sampling` - Pobieranie probek
Zlecenia, mapy poboru, GPS tracking, QA
- Apps: Sampling App (#1), Smart Sampling Maps (#2), Sampler App (#45)

### 3. `laboratory` - Laboratorium
LIMS, import wynikow, przetwarzanie, raportowanie
- Apps: Lab Results Viewer (#3), Lab LIMS (#46), Lab Results Smart Importer (#55)

### 4. `soil-intelligence` - Inteligencja glebowa (core domain)
Analizy CEC, mapy nutrientow, Digital Agronomist, scenariusze
- Apps: Soil Intelligence (#13), Soil Nutrient Maps (#4), Scenario Simulator (#20), Management Zones (#19), NDVI (#7), NDMI (#8), Water Stagnation (#9), Advanced Water Stress (#16)

### 5. `precision-ag` - Precision agriculture
VRA/VRS, plany nawozenia, editor, integracje maszynowe
- Apps: Fertilization Plans (#5), VRA Generator (#17), VRS Generator (#18), Fertilization Editor (#21), Plans PRO (#22)

### 6. `advisory` - Copilot & doradztwo
AI chat, efficiency copilot, AI parser, rekomendacje
- Apps: Meteotrack Copilot (#14), Efficiency Copilot (#15), Smart Anything AI Parser (#6)

### 7. `marketplace` - Marketplace nawozow + uslug
Katalog, matchmaking, zamowienia, booking, dostawcy
- Apps: Fertilizer Marketplace (#23), Order Tracker (#24), Match-Making (#25), Market Analyzer (#26), Fertilizers DB (#27), Service Finder (#64), Provider Dashboard (#65), Booking System (#66)

### 8. `farm-management` - FMS
Pola, uprawy, pogoda, plony, operacje, dokumenty, chat
- Apps: Field Manager (#28), Crop Planner (#29), Weather (#30), Yield Tracker (#31), Activity Logger (#32), Spray Records (#33), Inventory (#34), Equipment (#35), Tasks (#36), Costs (#37), Profitability (#38), Document Archive (#39), Compliance (#40), Notes (#41), Scouting (#42), Season Planner (#43), Farm Chat (#44), Ekoschema Planner (#61), Subsidy Generator (#62)

### 9. `ops` - Operacje wewnetrzne
Transport, sprzedaz, CRM, kampanie, command center
- Apps: Transport (#47), Sales CRM (#48), Partner Portal (#49), Delivery (#50), Routing (#51), Products DB (#52), Offer Creator (#53), Offer Viewer (#54), Sales Analyzer (#56), Contact Center (#57), Efficiency App (#58), Campaign Manager (#59), Ops Command Center (#60)

### 10. `notifications` - Powiadomienia
Email, SMS, push, Google Chat webhooks (via Twilio/SendGrid)
- Cross-cutting: subskrybuje eventy ze wszystkich kontekstow

### 11. `integrations` - Integracje zewnetrzne
Connectory maszynowe, KSEF, agrirouter
- Apps: JD Operations Center (#67), agrirouter Hub (#68), Machine Data Sync (#69), VRA Export (#70), VRS Export (#71), KSEF (#63)

---

## Architektura heksagonalna - wzorzec per context

```
packages/contexts/{context-name}/
  src/
    domain/           # Czysta logika biznesowa, zero importow infrastruktury
      entities/       # Aggregate roots + encje
      value-objects/  # Immutable value objects
      events/         # Domain events (definicje)
      ports/          # Interfejsy (driven + driving)
        driven/       # Repository, EventPublisher, ExternalService
        driving/      # Use case interfaces
      errors/         # Domain-specific errors
    application/      # Use cases / command & query handlers
      commands/       # Command handlers (write)
      queries/        # Query handlers (read)
    infrastructure/   # Adaptery implementujace porty
      persistence/    # Firestore repositories
      messaging/      # PubSub publishers/subscribers
      external/       # API clients (WorkOS, Stripe, Twilio, Claude)
      http/           # Cloud Function handlers (primary adapters)
    index.ts          # Eksport Cloud Functions
  tests/
    unit/             # Testy domain + application (mockowane porty)
    integration/      # Testy z Firestore emulator
```

### Przyklad: context `iam`

```
packages/contexts/iam/src/
  domain/
    entities/User.ts              # UserAggregate (uid, email, type, memberships)
    entities/Session.ts           # SessionEntity
    value-objects/Email.ts        # Email VO z walidacja
    value-objects/UserId.ts       # Branded type
    value-objects/FarmMembership.ts
    events/UserRegistered.ts
    events/UserLoggedIn.ts
    events/PhoneVerified.ts
    ports/
      driven/UserRepository.ts   # interface: findById, save, findByEmail
      driven/AuthProvider.ts     # interface: exchangeCode, createToken
      driven/AuditLogger.ts     # interface: log
      driving/AuthenticateUser.ts # use case interface
  application/
    commands/AuthenticateUserHandler.ts  # implementacja use case
    commands/VerifyPhoneHandler.ts
    commands/LogoutHandler.ts
    queries/GetUserProfileHandler.ts
  infrastructure/
    persistence/FirestoreUserRepository.ts
    external/WorkOSAuthProvider.ts
    external/FirebaseTokenMinter.ts
    http/authCallback.ts         # Cloud Function -> use case
    http/authLogout.ts
    messaging/UserEventsPublisher.ts
```

---

## Shared Kernel (minimalny)

```
packages/shared-kernel/src/
  types/
    branded-ids.ts    # UserId, FarmId, FieldId, SampleId (branded types)
    geo.ts            # GeoPoint, BoundingBox, Polygon
    timestamp.ts      # Timestamp VO
    result.ts         # Result<T, E> monad
  base/
    Entity.ts         # abstract Entity<Id>
    ValueObject.ts    # abstract ValueObject<Props>
    AggregateRoot.ts  # abstract AggregateRoot extends Entity + domainEvents[]
    DomainEvent.ts    # interface DomainEvent { id, occurredOn, aggregateId, type, payload }
  ports/
    Repository.ts     # generic Repository<T> interface
    EventPublisher.ts # interface EventPublisher { publish(event) }
  errors/
    DomainError.ts    # base DomainError class
```

**Zasada**: Konteksty NIGDY nie importuja z siebie nawzajem. Tylko z `shared-kernel`.

---

## Komunikacja miedzy kontekstami

### Event Bus (GCP PubSub)

```
Topic naming: meteotrack.{context}.{event}
Przyklad:    meteotrack.sampling.SampleCollected
             meteotrack.laboratory.ResultsReady
             meteotrack.soil-intelligence.AnalysisComplete
```

### Glowne przeplywy eventow

```
SAMPLING                  LABORATORY              SOIL-INTELLIGENCE         PRECISION-AG
SampleCollected -------> LabOrderCreated -------> AnalysisComplete -------> PlanGenerated
                         ResultsReady ----------> (triggers analysis)       VRAMapCreated
                                                                            |
ADVISORY <--- subskrybuje wszystkie powyzsze (kontekst AI)                  |
NOTIFICATIONS <--- subskrybuje wszystkie (email/SMS/push)                   |
MARKETPLACE <--- PlanGenerated (rekomendacje nawozow)  <--------------------+
```

### Event Envelope (standard)

```typescript
interface DomainEventEnvelope<T = unknown> {
  eventId: string;          // UUID
  eventType: string;        // np. "SampleCollected"
  aggregateId: string;      // np. sampleId
  aggregateType: string;    // np. "Sample"
  context: string;          // np. "sampling"
  occurredOn: string;       // ISO timestamp
  correlationId: string;    // trace across contexts
  causationId?: string;     // event that caused this
  payload: T;
  version: number;          // schema version
}
```

---

## API Gateway

Pojedynczy Cloud Function (Hono router) jako entry point:

```
/api/v1/iam/*              -> IAM context
/api/v1/sampling/*         -> Sampling context
/api/v1/laboratory/*       -> Laboratory context
/api/v1/soil-intelligence/* -> Soil Intelligence context
/api/v1/precision-ag/*     -> Precision Ag context
/api/v1/advisory/*         -> Advisory context
/api/v1/marketplace/*      -> Marketplace context
/api/v1/farm/*             -> Farm Management context
/api/v1/ops/*              -> Ops context
/api/v1/integrations/*     -> Integrations context
```

- `minInstances: 1` - eliminacja cold start dla glownego API
- Event workers (PubSub triggers) skaluja sie do zera
- Firebase Callable Functions jako alternatywa dla mobile

---

## Struktura mono-repo

```
meteotrack/
  package.json                    # root workspace
  turbo.json                      # Turborepo pipeline
  firebase.json                   # hosting + functions config
  firestore.rules
  firestore.indexes.json

  packages/
    # --- BACKEND CONTEXTS ---
    shared-kernel/                # Shared Kernel (branded IDs, base classes, ports)
      package.json                # @meteotrack/shared-kernel
      src/
      tests/

    contexts/
      iam/                        # @meteotrack/ctx-iam
        package.json
        src/
        tests/
      sampling/                   # @meteotrack/ctx-sampling
      laboratory/                 # @meteotrack/ctx-laboratory
      soil-intelligence/          # @meteotrack/ctx-soil-intelligence
      precision-ag/               # @meteotrack/ctx-precision-ag
      advisory/                   # @meteotrack/ctx-advisory
      marketplace/                # @meteotrack/ctx-marketplace
      farm-management/            # @meteotrack/ctx-farm-management
      ops/                        # @meteotrack/ctx-ops
      notifications/              # @meteotrack/ctx-notifications
      integrations/               # @meteotrack/ctx-integrations

    api-gateway/                  # @meteotrack/api-gateway
      package.json                # Hono router, aggregates all contexts
      src/
        index.ts                  # Cloud Function export
        routes/                   # per-context route registration
        middleware/               # auth, rate-limit, cors, logging

    # --- FRONTEND APPS ---
    web/                          # @meteotrack/web (Meteotrack App - Next.js)
      src/app/                    # istniejacy web app

    web-fms/                      # @meteotrack/web-fms (FMS App - React/Next.js)
    web-marketplace/              # @meteotrack/web-marketplace
    web-ops/                      # @meteotrack/web-ops

    # --- SHARED FRONTEND ---
    ui/                           # @meteotrack/ui (shared component library)
    web-shared/                   # @meteotrack/web-shared (hooks, utils, API client)

    # --- EXISTING ---
    shared/                       # @meteotrack/shared -> migracja do shared-kernel
    functions/                    # istniejace functions -> migracja do contexts/
```

---

## Migracja istniejacego kodu (Strangler Fig)

### Krok 1: Scaffolding
Utworzenie struktury `shared-kernel/` i `contexts/iam/` z hexagonalnym wzorcem.

### Krok 2: Migracja IAM
Przeniesienie istniejacego kodu auth do `contexts/iam/`:
- `packages/functions/src/auth/callback.ts` -> `contexts/iam/src/infrastructure/http/authCallback.ts`
- `packages/functions/src/auth/phone-verify.ts` -> `contexts/iam/src/application/commands/VerifyPhoneHandler.ts`
- `packages/functions/src/auth/nip-lookup.ts` -> `contexts/iam/src/application/queries/LookupNipHandler.ts`
- `packages/shared/src/types/auth.ts` -> rozdzielenie na domain entities + value objects w `contexts/iam/src/domain/`
- `packages/functions/src/lib/workos.ts` -> `contexts/iam/src/infrastructure/external/WorkOSAuthProvider.ts`
- `packages/functions/src/lib/firebase.ts` -> `shared-kernel` (wspoldzielone)
- `packages/functions/src/lib/audit.ts` -> `contexts/iam/src/infrastructure/persistence/FirestoreAuditLogger.ts`
- `packages/functions/src/middleware/auth-guard.ts` -> `api-gateway/src/middleware/auth.ts`

### Krok 3: Config context
Przeniesienie `packages/functions/src/config/*` -> albo do `contexts/iam/` (jesli auth-specific) albo do nowego `shared-kernel/config/`

### Krok 4: Nowe konteksty
Kazdy nowy context budujemy od razu w hexagonalnym wzorcu. Stary `packages/functions/` i `packages/shared/` staja sie deprecated i usuwane po pelnej migracji.

---

## Pliki do modyfikacji

| Plik | Akcja | Opis |
|------|-------|------|
| `package.json` | Edit | Dodanie nowych workspaces |
| `turbo.json` | Edit | Pipeline per context + gateway |
| `firebase.json` | Edit | Multi-codebase: api-gateway + event workers |
| `packages/shared-kernel/` | Create | Nowy package z base classes |
| `packages/contexts/iam/` | Create | Pierwszy context (migracja auth) |
| `packages/api-gateway/` | Create | Hono router |
| `packages/functions/src/index.ts` | Edit | Redirect do api-gateway (compat) |

---

## Turbo Pipeline (zaktualizowany)

```json
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["lib/**", ".next/**", "!.next/cache/**"]
    },
    "test": {
      "dependsOn": ["build"]
    },
    "test:unit": {},
    "test:integration": {
      "dependsOn": ["build"]
    },
    "deploy:functions": {
      "dependsOn": ["build"],
      "cache": false
    }
  }
}
```

---

## Firebase deployment (multi-codebase)

```json
{
  "functions": [
    {
      "source": "packages/api-gateway",
      "codebase": "api-gateway",
      "runtime": "nodejs20",
      "region": "europe-west1"
    },
    {
      "source": "packages/contexts/notifications",
      "codebase": "notifications",
      "runtime": "nodejs20",
      "region": "europe-west1"
    }
  ]
}
```

Kazdy context eksportuje swoje Cloud Functions. API Gateway agreguje HTTP handlers. Event workers (PubSub triggers) deployowane per context.

---

## Weryfikacja

### Po scaffoldingu:
```bash
cd /Users/iherszt24/dev/meteotrack
npm install                    # resolve workspaces
npm run build                  # all packages build
npm run test                   # all tests pass
```

### Po migracji IAM:
```bash
# Unit tests
npm run test --filter=@meteotrack/ctx-iam

# Integration tests z emulatorem
npm run emulators &
npm run test:integration --filter=@meteotrack/ctx-iam

# E2E: auth flow nadal dziala
# 1. Otworz localhost:5000
# 2. Kliknij "Zaloguj sie"
# 3. WorkOS redirect -> callback -> dashboard
```

### Po API Gateway:
```bash
# Sprawdz ze stare endpointy dzialaja (backwards compat)
curl http://localhost:5001/api/auth/callback?code=test
# Sprawdz nowe routing
curl http://localhost:5001/api/v1/iam/profile
```

---

## Stan implementacji (2026-02-03)

### Ukonczone

| Package | Status | Pliki | Uwagi |
|---------|--------|-------|-------|
| `packages/shared-kernel/` | ✅ Gotowy | 14 | Base classes, branded IDs, porty, errory |
| `packages/contexts/iam/` | ✅ Gotowy | 28 | Pelna migracja auth + DDD hexagonal, build OK |
| `packages/contexts/config/` | ⚠️ Do naprawy | 20 | Pelna struktura DDD, ale zalezy od legacy `@meteotrack/shared` |
| `packages/api-gateway/` | ✅ Gotowy | 3 | Agreguje IAM + Config Cloud Functions |
| 10 scaffoldow kontekstow | ✅ Gotowe | 15 kazdy | Pusta struktura DDD z .gitkeep |
| Root configs | ✅ Gotowe | 3 | package.json, turbo.json, firebase.json zaktualizowane |
| Specyfikacja | ✅ Gotowa | 2 | docs/meteotrack-spec.md + docs/ddd-architecture.md |
| **Build** | ✅ Przechodzi | 17/17 | Wszystkie pakiety kompiluja sie poprawnie |

### Naprawa: config context - usuniecie legacy dependency

**Problem**: `packages/contexts/config/` ma w dependencies `@meteotrack/shared` i w tsconfig reference do `../../shared` (legacy), mimo ze nigdzie nie importuje z tego pakietu. Powinien uzywac `@meteotrack/shared-kernel`.

**Plan naprawy** (2 pliki):

1. **`packages/contexts/config/package.json`** — zamienic:
   ```diff
   - "@meteotrack/shared": "*",
   + "@meteotrack/shared-kernel": "*",
   ```

2. **`packages/contexts/config/tsconfig.json`** — zamienic:
   ```diff
   - { "path": "../../shared" }
   + { "path": "../../shared-kernel" }
   ```
   Dodac brakujace `declaration` i `declarationMap` (spojnosc z innymi contextami).

3. **Weryfikacja**: `npm install && npx turbo run build --filter=@meteotrack/ctx-config`

### Istniejacy kod legacy (bez zmian - Strangler Fig)

```
packages/functions/src/          # Stary kod - nadal dziala, nie ruszamy
  auth/callback.ts               # -> zmigrowany do contexts/iam/
  auth/phone-verify.ts           # -> zmigrowany do contexts/iam/
  auth/nip-lookup.ts             # -> zmigrowany do contexts/iam/
  config/forms.ts                # -> zmigrowany do contexts/config/
  config/i18n.ts                 # -> zmigrowany do contexts/config/
  lib/firebase.ts                # -> skopiowany do ctx-iam + ctx-config
  lib/workos.ts                  # -> zmigrowany do contexts/iam/
  lib/audit.ts                   # -> zmigrowany do contexts/iam/ + config/
  middleware/auth-guard.ts       # -> wbudowany w ctx-iam http handlers

packages/shared/src/             # Stary kod - do deprecacji po pelnej migracji
  types/auth.ts                  # -> zmigrowany do contexts/iam/domain/
  types/config.ts                # -> zmigrowany do contexts/config/domain/
  types/forms.ts                 # -> zmigrowany do contexts/config/domain/
  types/i18n.ts                  # -> zmigrowany do contexts/config/domain/
  validators/nip.ts              # -> zmigrowany do contexts/iam/ (Nip VO)

packages/web/src/                # Frontend - bez zmian
```

### Konteksty bez kodu (przyszly development)

Te konteksty maja scaffoldy (strukture katalogow DDD + package.json + tsconfig) ale bez logiki biznesowej:

| Context | Priorytet | Kiedy? | Pierwsza funkcja do zbudowania |
|---------|-----------|--------|-------------------------------|
| `sampling` | 🔴 Wysoki | Sprint 1-2 | Zlecenie poboru, mapa punktow GPS |
| `laboratory` | 🔴 Wysoki | Sprint 2-3 | Import wynikow lab, parsowanie CSV/PDF |
| `notifications` | 🔴 Wysoki | Sprint 2 | Email via SendGrid, push |
| `soil-intelligence` | 🟡 Sredni | Sprint 3-5 | Analiza CEC, mapy nutrientow |
| `precision-ag` | 🟡 Sredni | Sprint 4-6 | Plany nawozenia basic, eksport VRA |
| `advisory` | 🟡 Sredni | Sprint 5-7 | Copilot chat (Claude API) |
| `farm-management` | 🟢 Niski | Sprint 6-10 | Field Manager, Activity Logger |
| `marketplace` | 🟢 Niski | Sprint 8-12 | Katalog nawozow, wyszukiwanie |
| `ops` | 🟢 Niski | Sprint 8-12 | Sampler App, Sales CRM |
| `integrations` | 🟢 Niski | Sprint 10+ | JD connector, agrirouter |
