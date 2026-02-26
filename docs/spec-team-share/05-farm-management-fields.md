# Modul "Pola" - Specyfikacja i Plan Implementacji

> **Status**: READY FOR REVIEW (transkrypcja audio zintegrowana)
> **Zrodla**: Analiza legacy code, 42 plikow GML, master-spec, best-in-class research, **transkrypcja audio** (Whisper medium)
> **Projekt**: Meteotrack - Field Manager (#28)
> **Bounded Context**: `packages/contexts/farm-management/`

---

## 1. TL;DR

- **Co**: Modul dodawania, edycji i zarzadzania polami rolnymi z mapa satelitarna, rysowaniem granic, importem LPIS z ARiMR i rotacja upraw
- **Dlaczego**: Pole to centralny byt calego Meteotrack - bez niego zadna inna funkcja (nawozenie, NDVI, sampling) nie ma sensu. Obecnie istnieja tylko mock dane
- **Jak**: Mapbox GL JS na mapie, DDD hexagonal backend w farm-management context, LPIS WFS integration, offline-first, 3-fazowy rollout

---

## 2. Stan Obecny (co juz istnieje)

### Backend
- `packages/contexts/farm-management/` - **pusty stub** (tylko .gitkeep)
- `packages/shared-kernel/src/types/geo.ts` - GeoPoint, BoundingBox, GeoPolygon
- `packages/shared-kernel/src/types/branded-ids.ts` - FieldId, FarmId z factory functions

### Frontend
- `packages/web/src/app/(dashboard)/fields/page.tsx` - lista pol (grid 1-3 kolumny, mock dane)
- `packages/web/src/app/(dashboard)/fields/[id]/field-detail-client.tsx` - detale pola (pH gauge, nutrienty, plan nawozenia)
- `packages/web/src/components/dashboard/field-overview-widget.tsx` - widget na dashboardzie
- `packages/web/src/lib/mock-data/farm.ts` - 6 mock pol (Zachodnie, za Lasem, Dolne, przy Drodze, Polnocne, Laki)
- `packages/web/src/components/ui/` - card, badge, gauge, progress-bar, stat-card, skeleton

### Design System
- Tailwind: paleta `soil` (brazy), `field` (zielenie), `harvest` (ambery)
- Font: display (Georgia), body (system-ui), mono
- Animacje: fade-in-up, slide-in
- **Brak biblioteki map** - do zainstalowania

### Legacy App (Referencja)
- `/dev/Meteotrack_legacy_app_gitlab_repo/` - pelna produkcyjna aplikacja
- Juz uzywa **react-map-gl/mapbox** v7, satellite-streets-v11, Turf.js, Poland-centered viewport
- Gotowe wzorce: BaseMap, FarmlandClickDetectionLayer, PlotsBoundaryLayer, SoilContoursLayer, HipsometryLayer
- Geospatial utility class: polygon validation, area calc, coordinate conversions
- Farmland hooks: useFarmlands, useSelectedFarmland, useFarmlandCondition
- Python standalone: sampling-zones, spatial-operations, management-zones-processor
- **Szczegoly w sekcji 15**

### Specyfikacja
- `docs/spec/master-spec.md` (298KB) - App #28 Field Manager: Primary mobile / Secondary web
- Freemium: 3 pola + 50 ha (free) -> unlimited (premium)
- Tryby: AUTO-PILOT, AGRONOM, COPILOT

---

## 3. Inspiracja - Best-in-Class Analysis

Przeanalizowano: FieldView (Bayer), John Deere Operations Center, Trimble, OneSoil, Agrivi, Cropio, Granular

### Kluczowe wnioski:
1. **LPIS-first onboarding** - import z ARiMR jednym tapnieciem (zamiast recznego rysowania)
2. **Wiele metod granic**: rysowanie na mapie, GPS walk/drive, import SHP/KML/GeoJSON, LPIS, AI satellite
3. **Progressive precision**: telefon GPS (3-5m) do scoutingu, RTK (2.5cm) do automatyki maszyn
4. **Field Card** - centralne miejsce: granica, uprawa, rotacja, gleba, NDVI, notatki
5. **Offline-first** - cache geometrii, tile'ow mapy, kolejka mutacji
6. **Outdoor UX** - wysoki kontrast, duze touch targets (44pt+), czytelne w sloncu
7. **Hierarchia**: Gospodarstwo -> Blok/Grupa -> Pole -> Strefa zarzadzania

---

## 3b. Wymagania z Audio (Transkrypcja)

Pelna transkrypcja: `/tmp/whisper_output/fields-module-initial-spec.json`

### 3b.1 Kluczowe wymagania biznesowe (nie uwzglednione wczesniej)

1. **Gospodarstwa jako pod-organizacje z rotacja roczna**
   - Doplaty do 300 ha -> rodziny dziela na kilka-kilkanascie gospodarstw
   - Pole moze nalezec do "kuzyna A" w 2024, a "kuzyna B" w 2025
   - **Musimy trzymac historie przynaleznosci pola do gospodarstwa per rok**
   - Kazde gospodarstwo ma **kod producenta** (9 cyfr z ARiMR)

2. **Trzy warstwy nazewnictwa pola**:
   - **Nazwa wlasna rolnika** (do komend glosowych/tekstowych, np. "Zachodnie")
   - **Nazwa formalna z wniosku o doplaty** (literki: AB, Y, NW) - **zmienia sie co rok!**
   - **Numery dzialek ewidencyjnych** (gmina/powiat/obreb/numer) - identyfikator formalny

3. **Relacja Pole <-> Dzialki Ewidencyjne = N:M**
   - Jedno pole moze skladac sie z WIELU dzialek ewidencyjnych
   - Jedna dzialka ewidencyjna moze zawierac WIELE pol
   - **To sie zmienia co roku** (inny podzial)

4. **Mapy poboru/nawozenia moga obejmowac wiele pol**
   - Relacje: Pole -> Mapa, Pole -> Gospodarstwo, Pole -> Konto
   - Uwaga na przyszle moduly (nawozenie, sampling)

5. **Uprawa moze byc wspolna dla wielu pol lub podzielona na jednym polu**
   - Wiele pol z ta sama uprawa = jedna "mapa uprawy"
   - Jedno pole z dwoma uprawami -> potrzebna funkcja **dzielenia pola**

### 3b.2 Metody Tworzenia Pol (priorytetowo)

1. **Import GML/CSV z wnioskow o doplaty** (GLOWNY - juz mamy pliki!)
2. **Import SHP, KML** - standardowe formaty geospatial
3. **Import z systemow do zarzadzania polami** (deep research needed)
4. **Magic Importer ("Import Everything")** - drop zone, auto-parsowanie dowolnych plikow
5. **Parser numerow dzialek** z tekstow/zdjec -> ekstrakcja pelnych numerow
6. **Wyszukiwarka ULDK** - hierarchiczna: wojewodztwo -> powiat -> gmina -> obreb -> dzialka
7. **Klikniecie na mapie** - single click = zlap cala dzialke (ULDK), double click = docinaj do granic uprawy (AI/satelita)
8. **Reczne rysowanie na mapie** - polygon tool

### 3b.3 Wymagania UI/UX z audio

1. **Przy imporcie GML**:
   - Rozne GMLe z roznymi kodami producentow -> auto-przypisanie do gospodarstw
   - Nowe gospodarstwa tworzone z kodem producenta
   - Uzytkownik moze: pominac pole, edytowac wierzcholki, dzielic pole, przypisac do gospodarstwa

2. **Widoki listy pol**:
   - **Mapa** z kolorami (wg upraw LUB gospodarstw, przelacznik)
   - **Tabela** z sortowaniem/filtrowaniem
   - **Kafelki/miniaturki** z mini-mapami
   - Zaawansowane filtry: pH < 5.5, badania < 3 lata, gospodarstwo = "Zenek", uprawa, zasobnosc

3. **Bulk actions po selekcji/filtrowaniu**:
   - Dodaj uprawy na dany sezon
   - Stworz plan nawozenia
   - Wygeneruj wniosek o doplaty
   - Przenies do innego gospodarstwa
   - Zbiorowa edycja metadanych

4. **Aktualnosc zdjec satelitarnych** - Mapbox satellite tiles musza byc mozliwie najnowsze (las zniknal, pole wylaczone z produkcji)

5. **"Docinaj do granic roboczych"** - zaawansowana funkcja AI boundary detection z satelity

### 3b.4 Research Do Zrobienia (z audio)

- [ ] Integracja ULDK - sprawdzic legacy code, wykorzystac istniejacy setup
- [ ] Specyfikacja doplat - jak wyglada oznaczenie_uprawy (literki)
- [ ] "Import & Parse Everything" app z master-spec - docelowa integracja
- [ ] Zasobnosci: czy przypisane do mapy czy do pola? (parkujemy jako research)
- [ ] Najlepsze satelitarne tile'e Mapbox - konfiguracja dla najnowszych zdjec

---

## 4. Model Danych

### 4.1 Firestore Collections

```
accounts/{accountId}/
  farms/{farmId}                      <- Gospodarstwo (pod-organizacja, kod producenta)
    fields/{fieldId}                  <- Aggregate root - Pole
      boundary_revisions/{revisionId} <- Audit trail granic
      crop_rotations/{entryId}        <- Jeden doc per sezon
      management_zones/{zoneId}       <- Strefy zarzadzania
      notes/{noteId}                  <- Notatki polowe
    members/{uid}                     <- Czlonkowie zespolu gospodarstwa (owner/manager/worker/viewer)
    invitations/{invitationId}        <- Zaproszenia do zespolu (pending/accepted/cancelled/expired)
    field_assignments/{assignmentId}  <- Przynaleznosc pola do gospodarstwa per rok
  cadastral_parcels/{parcelId}        <- Dzialki ewidencyjne (cache ULDK)
```

### 4.2 Field Entity (TypeScript)

```typescript
// packages/contexts/farm-management/src/domain/entities/Field.ts

type SoilCategory =
  | 'glina_lekka' | 'glina_srednia' | 'glina_ciezka'
  | 'piasek_gliniasty' | 'piasek_luzny'
  | 'czarnoziem' | 'torf' | 'less' | 'redzina';

type FieldStatus = 'active' | 'fallow' | 'archived' | 'pending_review';

type BoundarySource =
  | 'manual_draw' | 'gps_walk' | 'gps_drive'
  | 'lpis_import' | 'shapefile_import' | 'kml_import'
  | 'geojson_import' | 'csv_import' | 'ai_detected'
  | 'uldk_click' | 'magic_import';

interface FieldProps {
  farmId: FarmId;                        // AKTUALNE gospodarstwo (moze sie zmieniac co rok!)
  accountId: AccountId;                  // Konto wlasciciela (stale)

  // === Nazewnictwo (3 warstwy z audio) ===
  name: string;                          // Nazwa wlasna rolnika (1-60 zn), np. "Zachodnie"
  formalDesignations: FormalDesignation[]; // Nazwy z wnioskow o doplaty (per rok)

  displayColor: string;                  // hex
  status: FieldStatus;

  // === Geometria ===
  boundary: GeoPolygon | null;           // GeoJSON Polygon
  boundarySource: BoundarySource | null;
  areaHectares: number;                  // auto-calculated z geometrii
  centroid: GeoPoint | null;             // auto-calculated

  // === Dzialki ewidencyjne (relacja N:M!) ===
  cadastralParcelIds: CadastralParcelId[]; // Wiele dzialek ew. moze skladac sie na 1 pole
  // UWAGA: Jedna dzialka ew. moze tez nalezec do wielu pol (odwrotna relacja)

  soilCategory: SoilCategory | null;
  lpisParcelId: LpisParcelId | null;     // link do ARiMR

  currentCropRotationEntryId: CropRotationEntryId | null;
  // Denormalizowane dla list queries:
  currentCropName: string | null;
  currentCropVariety: string | null;
  previousCropName: string | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: UserId;
}

// Nazwa formalna z wniosku o doplaty - ZMIENIA SIE CO ROK
interface FormalDesignation {
  seasonYear: number;                    // np. 2025
  designation: string;                   // np. "AB", "Y", "NW" (literki z wniosku)
  applicationId: string | null;          // np. "068297014-PLA-25-0001"
}

// Przypisanie pola do gospodarstwa per rok (historia rotacji miedzy gospodarstwami)
interface FieldFarmAssignment {
  fieldId: FieldId;
  farmId: FarmId;
  seasonYear: number;                    // np. 2025
  reason: string | null;                 // np. "przeniesienie do kuzyna Jana"
  createdAt: Timestamp;
}
```

### 4.2b Farm Entity (Gospodarstwo - nowe z audio!)

```typescript
// packages/contexts/farm-management/src/domain/entities/Farm.ts

interface FarmProps {
  accountId: AccountId;                  // Konto wlasciciela
  name: string;                          // np. "Gospodarstwo Zenek", "Jan Kowalski"
  producerCode: string | null;           // Kod producenta ARiMR (9 cyfr, np. "068297014")
  // Doplaty do 300 ha -> rodziny dziela na kilka gospodarstw
  totalAreaHectares: number;             // Suma powierzchni pol (denormalizowane)
  fieldCount: number;                    // Liczba pol (denormalizowane)
  status: 'active' | 'archived';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### 4.2c Team Members & Invitations (Firestore Schema - zaimplementowane!)

```
accounts/{accountId}/farms/{farmId}/members/{uid}
├── uid: string
├── display_name: string
├── email: string
├── role: 'owner' | 'manager' | 'worker' | 'viewer'
├── joined_at: Timestamp
└── invited_by?: string

accounts/{accountId}/farms/{farmId}/invitations/{invitationId}
├── email: string (lowercase)
├── role: 'manager' | 'worker' | 'viewer'
├── status: 'pending' | 'accepted' | 'cancelled' | 'expired'
├── invited_by: string (uid)
├── invited_by_name: string
├── farm_name: string
├── created_at: Timestamp
└── expires_at: Timestamp (7 days TTL)
```

```typescript
// packages/contexts/farm-management/src/domain/entities/FarmMember.ts

type FarmMemberRole = 'owner' | 'manager' | 'worker' | 'viewer';

interface FarmMemberProps {
  uid: string;
  displayName: string;
  email: string;
  role: FarmMemberRole;
  joinedAt: Timestamp;
  invitedBy?: string;              // uid of the user who invited this member
}

// packages/contexts/farm-management/src/domain/entities/FarmInvitation.ts

type InvitationStatus = 'pending' | 'accepted' | 'cancelled' | 'expired';

interface FarmInvitationProps {
  email: string;                   // lowercase, validated format
  role: 'manager' | 'worker' | 'viewer'; // owner cannot be invited
  status: InvitationStatus;
  invitedBy: string;               // uid
  invitedByName: string;
  farmName: string;
  createdAt: Timestamp;
  expiresAt: Timestamp;            // 7 days TTL from creation
}

// FarmMembership type (on user profile / custom claims)
interface FarmMembership {
  farm_id: string;
  farm_name: string;
  role: FarmMemberRole;
  account_id?: string;             // For cross-account access (multi-context switching)
}
```

### 4.2d CadastralParcel Entity (Dzialka Ewidencyjna - nowe z audio!)

```typescript
// Dzialka ewidencyjna - cache z ULDK, relacja N:M z polami
interface CadastralParcelProps {
  // Pelny numer: gmina/powiat/obreb/numer_dzialki
  fullNumber: string;                    // np. "220106_5.0008.38"
  terytGminy: string;                    // np. "220106"
  obreb: string;                         // np. "5.0008"
  nrDzialki: string;                     // np. "38" lub "54/4"
  boundary: GeoPolygon | null;           // z ULDK
  areaHectares: number | null;
  // Powiazane pola (odwrotna strona relacji N:M)
  fieldIds: FieldId[];
  lastSyncedFromUldk: Timestamp | null;
}
```

### 4.3 CropRotationEntry

```typescript
interface CropRotationEntryProps {
  fieldId: FieldId;
  seasonYear: number;                     // np. 2025
  seasonType: 'main' | 'cover' | 'catch' | 'stubble';
  cropName: string;                       // np. 'Pszenica ozima'
  cropVariety: string | null;
  sowingDate: Timestamp | null;
  harvestDate: Timestamp | null;
  yieldTonnesPerHa: number | null;
  capCompliant: boolean;                  // EKO/Cross-compliance
  notes: string | null;
}
```

### 4.4 BoundaryRevision (audit trail)

```typescript
interface BoundaryRevisionProps {
  fieldId: FieldId;
  boundary: GeoPolygon;
  source: BoundarySource;
  areaHectares: number;
  reason: string;
  createdAt: Timestamp;
  createdBy: UserId;
}
```

### 4.5 ManagementZone

```typescript
type ZoneType = 'soil_type' | 'yield_potential' | 'ndvi_cluster' | 'custom';

interface ManagementZoneProps {
  fieldId: FieldId;
  name: string;
  zoneType: ZoneType;
  boundary: GeoPolygon;
  areaHectares: number;
  properties: Record<string, unknown>;
}
```

### 4.6 Porownanie z Legacy Data Model

| Aspekt | Legacy (Postgres/TypeORM) | V2 (Firestore/DDD) |
|--------|--------------------------|---------------------|
| Farmland -> Geometry | 1:1 (Farmland + AgroGeometry) | Unified Field entity z boundary inline |
| Spatial storage | PostGIS geometry column (SRID 4326) | GeoJSON w Firestore + GeoHash index |
| Plots/LPIS | `plots?: string[]` w AgroGeometry | `lpisParcelId` + `cadastralReference` |
| Crop | ManyToOne relacja do Crop entity | Denormalizowane cropName + osobna CropRotation subcollection |
| Area | Obliczane w runtime (Turf.js) | Pre-calculated w `areaHectares`, odswiezane przy zmianach boundary |
| Centroid | Getter na entity (`get centroid()`) | Pre-calculated w dokumencie Firestore |
| JD integration | `jdFieldId` w AgroGeometry | Przyszla integracja - out of scope MVP |
| Status | `isActive: boolean` | Enum: active/fallow/archived/pending_review |
| Audit trail | Brak | BoundaryRevision subcollection |
| Soil data | Brak w entity | `soilCategory` inline + future SoilSample subcollection |
| History | `temperatures`, `historicalData` relacje | Osobne contexts (weather, analytics) |

**Kluczowa roznica**: Legacy app rozdziela farmland (metadata) od geometry (polygon) w osobne tabele. V2 laczy to w jeden aggregate root `Field` z geometry inline, co upraszcza queries w Firestore i eliminuje JOINy.

### 4.7 Shared Kernel Extensions

**Nowe branded IDs** w `shared-kernel/src/types/branded-ids.ts`:
- `ManagementZoneId`, `CropRotationEntryId`, `BoundaryRevisionId`, `LpisParcelId`
- `CadastralParcelId`, `AccountId`, `ProducerCode` (nowe z audio)
- `FieldFarmAssignmentId` (nowe z audio - historia przynaleznosci)
- `FarmInvitationId` (nowe - team management)

**FarmMembership type** teraz zawiera `account_id?: string` dla cross-account access (multi-context switching).

**Nowe geo types** w `shared-kernel/src/types/geo.ts`:
- `GeoMultiPolygon`, `GeoGeometry`, `GeoFeature<G,P>`
- `calculateBoundingBox(polygon)`, `calculateAreaHectares(polygon)`

---

## 5. Backend - farm-management Context (DDD Hexagonal)

### 5.1 Struktura katalogow

```
packages/contexts/farm-management/src/
  domain/
    entities/          Field, Farm, CadastralParcel, CropRotationEntry, BoundaryRevision,
                       ManagementZone, FieldFarmAssignment,
                       FarmMember, FarmInvitation
    value-objects/     FieldName, FieldArea, FieldBoundary, CropName, DisplayColor,
                       ProducerCode, CadastralNumber, FormalDesignation
    events/            FieldCreated, FieldBoundaryUpdated, FieldDeleted,
                       CropRotationRecorded, FieldAssignedToFarm,
                       FarmCreated, CadastralParcelLinked,
                       FarmMemberAdded, FarmMemberRemoved, FarmMemberRoleChanged,
                       FarmInvitationCreated, FarmInvitationAccepted, FarmInvitationCancelled...
    errors/            FieldNotFoundError, FreemiumLimitError, InvalidBoundaryError,
                       FarmNotFoundError, CadastralParcelConflictError,
                       DuplicateEmailInAccountError, SelfInviteError, CannotRemoveOwnerError
    ports/
      driven/          FieldRepository, FarmRepository, CadastralParcelRepository,
                       LpisDataProvider, UldkDataProvider, EventPublisherPort
      driving/         CreateField, UpdateFieldBoundary, DeleteField,
                       ImportFieldsFromLpis, ImportFieldsFromFile,
                       CreateFarm, AssignFieldToFarm,
                       LinkCadastralParcels...

  application/
    commands/          CreateFieldHandler, UpdateFieldBoundaryHandler, DeleteFieldHandler,
                       ImportFieldsFromGmlHandler, ImportFieldsFromShpHandler,
                       ImportFieldsFromMagicHandler (auto-detect format),
                       SplitFieldHandler, MergeFieldHandler,
                       RecordCropRotationHandler,
                       CreateFarmHandler, AssignFieldToFarmHandler,
                       LinkCadastralParcelsHandler,
                       ParseCadastralNumbersHandler (z tekstu/zdjecia)
    queries/           ListFieldsByFarmHandler, GetFieldDetailHandler,
                       SearchFieldsNearLocationHandler,
                       SearchCadastralParcelsHandler (ULDK),
                       ListFarmsByAccountHandler,
                       FilterFieldsAdvancedHandler (pH, badania, gospodarstwo, uprawa)
    middleware/        FreemiumGuard (3 pola / 50 ha)

  infrastructure/
    persistence/       FirestoreFieldRepository, FirestoreFarmRepository,
                       FirestoreCadastralParcelRepository, FirestoreFieldMapper
    external/          ArimrLpisAdapter (WFS/WMS), UldkAdapter,
                       GoogleGeocodingAdapter, GmlParser, ShpParser,
                       KmlParser, CsvParser, MagicFileDetector
    http/              fieldFunctions.ts, farmFunctions.ts, teamFunctions.ts,
                       lpisImportFunction.ts, fileImportFunction.ts,
                       uldkSearchFunction.ts
    messaging/         FieldEventPublisher

  index.ts             (eksporty do api-gateway)
```

### 5.2 Cloud Functions API

```
# === Gospodarstwa ===
POST   /api/farms                                     -> CreateFarm
GET    /api/farms                                     -> ListFarmsByAccount
GET    /api/farms/{farmId}                            -> GetFarmDetail
PATCH  /api/farms/{farmId}                            -> UpdateFarm

# === Zespol / Team Management (zaimplementowane - teamFunctions.ts) ===
GET    /api/farms/{farmId}/members                     -> listFarmMembers (members + pending invitations, lazy-populates owner)
POST   /api/farms/{farmId}/members/invite              -> inviteFarmMember (validates email, prevents self-invite, unique across ALL farms in account)
DELETE /api/farms/{farmId}/members/{uid}                -> removeFarmMember (cannot remove owner or self, cleans farm_memberships + team_accounts claim)
PATCH  /api/farms/{farmId}/members/{uid}/role           -> changeFarmMemberRole (cannot change owner's role)
POST   /api/farms/{farmId}/invitations/{id}/cancel      -> cancelFarmInvitation (sets status to 'cancelled')
POST   /api/farms/{farmId}/invitations/{id}/accept      -> acceptFarmInvitation (validates pending+not expired+email match, unique email across account, adds to members, writes farm_memberships[] with account_id, sets team_accounts custom claim)

# === Pola (CRUD) ===
POST   /api/farms/{farmId}/fields                    -> CreateField
GET    /api/farms/{farmId}/fields                    -> ListFieldsByFarm
GET    /api/farms/{farmId}/fields/{fieldId}          -> GetFieldDetail
PATCH  /api/farms/{farmId}/fields/{fieldId}          -> UpdateFieldMetadata
PUT    /api/farms/{farmId}/fields/{fieldId}/boundary -> UpdateFieldBoundary
DELETE /api/farms/{farmId}/fields/{fieldId}          -> DeleteField

# === Import (rozszerzony z audio) ===
POST   /api/farms/{farmId}/fields/import/gml         -> ImportFieldsFromGml (GML z ARiMR)
POST   /api/farms/{farmId}/fields/import/shp         -> ImportFieldsFromShp
POST   /api/farms/{farmId}/fields/import/kml         -> ImportFieldsFromKml
POST   /api/farms/{farmId}/fields/import/csv         -> ImportFieldsFromCsv
POST   /api/farms/{farmId}/fields/import/magic       -> ImportFieldsFromMagic (auto-detect!)
POST   /api/farms/{farmId}/fields/import/parse-text  -> ParseCadastralNumbers (z tekstu/zdjecia)

# === Operacje na polach ===
POST   /api/farms/{farmId}/fields/{fieldId}/split    -> SplitField
POST   /api/farms/{farmId}/fields/merge              -> MergeFields
POST   /api/farms/{farmId}/fields/{fieldId}/assign   -> AssignFieldToFarm (przenies do innego gosp.)
POST   /api/farms/{farmId}/fields/{fieldId}/crop-rotation -> RecordCropRotation
POST   /api/farms/{farmId}/fields/{fieldId}/cadastral -> LinkCadastralParcels

# === ULDK / Dzialki ewidencyjne ===
GET    /api/uldk/search                               -> SearchCadastralParcels (hierarchiczne)
GET    /api/uldk/parcel/{fullNumber}                  -> GetCadastralParcelDetail
GET    /api/uldk/click?lat={lat}&lng={lng}            -> GetParcelAtLocation

# === Zaawansowane filtrowanie (z audio) ===
POST   /api/farms/{farmId}/fields/filter              -> FilterFieldsAdvanced (pH, badania, uprawa...)
POST   /api/farms/{farmId}/fields/bulk-action         -> BulkAction (przenies, dodaj uprawe, etc.)
```

### 5.3 FreemiumGuard

Server-side enforcement w kazdym command handler:
- Free: max 3 pola, max 50 ha lacznej powierzchni
- Premium: unlimited
- Przy probie przekroczenia: `FreemiumLimitError` + response z upsell info

### 5.4 Team Management - Cloud Functions (zaimplementowane!)

6 Cloud Functions w `teamFunctions.ts` obslugujacych pelny lifecycle zespolu gospodarstwa:

#### 5.4.1 Funkcje Cloud Functions

| Funkcja | Opis | Walidacje |
|---------|------|-----------|
| `listFarmMembers` | Lista czlonkow + pending zaproszenia. Lazy-populates owner uzywajac Firebase Admin Auth. | Wymaga autentykacji, dostep do farmy |
| `inviteFarmMember` | Tworzy zaproszenie. | Walidacja formatu email, brak self-invite, unikalnosc email we WSZYSTKICH farmach w koncie (nie tylko docelowej) |
| `removeFarmMember` | Usuwa czlonka z farmy. | Nie mozna usunac ownera ani siebie. Czysci `farm_memberships[]` i `team_accounts` custom claim |
| `changeFarmMemberRole` | Zmiana roli (manager/worker/viewer). | Nie mozna zmienic roli ownera |
| `cancelFarmInvitation` | Ustawia status zaproszenia na 'cancelled'. | Zaproszenie musi byc w statusie 'pending' |
| `acceptFarmInvitation` | Akceptacja zaproszenia. | Waliduje: status pending, nie wygaslo, email match. Sprawdza unikalnosc email w koncie. Dodaje do members, zapisuje `farm_memberships[]` z `account_id`, ustawia `team_accounts` custom claim |

#### 5.4.2 Multi-context Switching (przełączanie kontekstu)

Uzytkownik moze byc jednoczesnie **owner na swoim koncie** ORAZ **worker na innym koncie**. Mechanizm:

- `resolveAccountId()` waliduje parametr `__account_id` przez `team_accounts` custom claim na tokenie Firebase Auth
- Firestore Security Rules uzywaja `isAccountOwnerOrTeamMember()` do autoryzacji dostepu
- `FarmMembership` zawiera `account_id?: string` umozliwiajace cross-account access
- Frontend moze przelaczac kontekst konta bez ponownego logowania

#### 5.4.3 Unique Email/Phone Constraint per Account

Zarowno `inviteFarmMember` jak i `acceptFarmInvitation` skanuja **WSZYSTKIE farmy w koncie** aby zapobiec duplikatom emaili. Jeden email/telefon moze byc czlonkiem wielu farm w roznych kontach, ale nie moze wystapic wiecej niz raz w tym samym koncie.

#### 5.4.4 Account Deletion Impact on Farm Data

Gdy konto uzytkownika jest anonimizowane (GDPR/RODO):

| Element | Zachowanie przy anonimizacji | Zachowanie przy purge (Phase 3) |
|---------|------------------------------|-------------------------------|
| Farm member entries | `display_name: "Usuniety uzytkownik"`, `email: "deleted@anon.meteotrack.pl"` | Hard-delete dokumentow members |
| Invitations sent by user | `invited_by_name: "Usuniety uzytkownik"` | Retencja historyczna |
| Treatment records, plans | `created_by: uid` zachowane, wyswietla "Usuniety uzytkownik" | Retencja historyczna (dane agronomiczne) |
| Custom claims | `team_accounts` i `farm_memberships` wyczyszczone | N/A (konto juz usuniete) |

---

## 6. Frontend - React/Next.js

### 6.1 Biblioteka Map: Mapbox GL JS

**Wybor**: `react-map-gl` v7 + `@mapbox/mapbox-gl-draw`

**Walidacja**: Legacy app produkcyjnie uzywa dokladnie tego stacku (`react-map-gl/mapbox` + `satellite-streets-v11`). Sprawdzone w produkcji z tysiącami pol polskich rolnikow.

Dlaczego nie Leaflet:
- Mapbox: WebGL rendering (tysiace polygonow @ 60fps), wbudowane satellite tiles, natywny draw tool ze snappingiem, offline tile plugin, 3D terrain
- Leaflet: DOM-based (degraduje z duza iloscia warstw), wymaga 5+ pluginow, brak rotacji mapy na mobile

### 6.2 Nowe Komponenty

```
packages/web/src/components/fields/
  FieldMap.tsx                    -- Glowna mapa (react-map-gl), satellite layer
  FieldDrawTool.tsx               -- Rysowanie/edycja polygonow (mapbox-gl-draw)
  FieldPolygonLayer.tsx           -- Renderuje pola jako kolorowe polygony (wg upraw LUB gospodarstw!)
  FieldPopup.tsx                  -- Popup z nazwa, area, uprawa, gospodarstwo po kliknieciu
  FieldMiniMap.tsx                -- Mala statyczna mapa na kartach pol
  FieldCard.tsx                   -- Rozszerzony card z mini-mapa i rotacja
  FieldListView.tsx               -- 3 tryby widoku: mapa / tabela / kafelki (z audio!)
  FieldTableView.tsx              -- Widok tabelaryczny z sortowaniem (nowy z audio!)
  FieldTileView.tsx               -- Widok kafelkow z miniaturkami (nowy z audio!)
  FieldDetailView.tsx             -- Rozszerzony detail (mapa, rotacja, gleba, plany)
  CropRotationTimeline.tsx        -- Pozioma os czasu rotacji upraw
  FieldClickCaptureLayer.tsx      -- Single click = zlap dzialke z ULDK (z audio!)
  FieldAdvancedFilters.tsx        -- Zaawansowane filtry: pH, badania, gosp., uprawa (z audio!)
  FieldBulkActions.tsx            -- Akcje po selekcji: przenies, dodaj uprawe, plan nawozenia (z audio!)
  FarmSelector.tsx                -- Wybor/tworzenie gospodarstwa (z audio!)
  FarmAssignmentHistory.tsx       -- Historia przynaleznosci pola do gospodarstw (z audio!)

  AddFieldWizard/
    index.tsx                     -- Multi-step wizard (state machine)
    StepChooseMethod.tsx          -- Wybor metody: rysuj, importuj GML, importuj plik, ULDK, magic
    StepDrawBoundary.tsx          -- Mapa z narzedziem do rysowania + edycja wierzcholkow
    StepImportGml.tsx             -- Upload GML z ARiMR (GLOWNY FLOW - z audio!)
    StepImportFile.tsx            -- Upload SHP/KML/GeoJSON/CSV
    StepMagicImport.tsx           -- Drop zone "Import Everything" (z audio!)
    StepConfirmBoundary.tsx       -- Review polygon, area, satellite + opcja dzielenia pola (z audio!)
    StepAssignFarm.tsx            -- Przypisanie do gospodarstwa (z audio!)
    StepFieldDetails.tsx          -- Nazwa wlasna + kolor + uprawa

  LpisParcelBrowser.tsx           -- Wyszukiwanie i wybor dzialek ARiMR
  UldkSearchBrowser.tsx           -- Hierarchiczny ULDK: woj->pow->gm->obr->dz (z audio!)
  ImportFileHandler.tsx           -- Parsowanie plikow (shpjs, @tmcw/togeojson)
  MagicFileDetector.tsx           -- Auto-detekcja formatu pliku (z audio!)
  CadastralParcelParser.tsx       -- Parser numerow dzialek z tekstu/zdjec (z audio!)
```

### 6.3 Hooki

```
packages/web/src/hooks/
  useFields.ts                    -- React Query, lista pol, optimistic updates
  useFieldDetail.ts               -- Pojedyncze pole + rotacja + strefy + historia gospodarstw
  useFieldMap.ts                  -- Stan mapy (viewport, selected, draw mode, color scheme)
  useFarms.ts                     -- Lista gospodarstw + CRUD (z audio!)
  useFarmAssignment.ts            -- Przenoszenie pola miedzy gospodarstwami (z audio!)
  useLpisSearch.ts                -- Wyszukiwanie dzialek LPIS
  useUldkSearch.ts                -- Hierarchiczne wyszukiwanie ULDK (z audio!)
  useFieldFilters.ts              -- Zaawansowane filtry: pH, badania, gosp., uprawa (z audio!)
  useFieldBulkActions.ts          -- Bulk operations po selekcji (z audio!)
  useFileImport.ts                -- Import plikow GML/SHP/KML/CSV + magic detect (z audio!)
  useCadastralParser.ts           -- Parser numerow dzialek z tekstu (z audio!)
  useFreemiumLimits.ts            -- Licznik pol/ha, limit info, upsell state
  useMapClickCapture.ts           -- Click na mapie -> zlap dzialke z ULDK (z audio!)
```

### 6.4 Rozszerzenie Istniejacych Plikow

| Plik | Zmiany |
|------|--------|
| `fields/page.tsx` | 3 tryby widoku (mapa/tabela/kafelki), zaawansowane filtry, bulk actions, useFields() zamiast mock |
| `fields/[id]/field-detail-client.tsx` | FieldMiniMap u gory, CropRotationTimeline, FarmAssignmentHistory, dzialki ewidencyjne, przyciski edycji |
| `lib/mock-data/types.ts` | Dodanie boundary, farmId, cadastralParcelIds do MockField |
| `lib/mock-data/farm.ts` | Dodanie sample GeoJSON boundaries + mock gospodarstw |

### 6.5 Nowe Routes

```
/fields                 -> FieldListView (3 widoki: mapa/tabela/kafelki)
/fields/add             -> AddFieldWizard
/fields/add/gml         -> AddFieldWizard starting at GML import step
/fields/add/uldk        -> AddFieldWizard starting at ULDK search step
/fields/add/magic       -> Magic import (drop zone)
/fields/import          -> Bulk import flow (wiele plikow)
/fields/[id]            -> FieldDetailView (rozszerzony)
/fields/[id]/edit       -> Edycja metadanych
/fields/[id]/boundary   -> Edycja granicy na mapie (z edycja wierzcholkow)
/fields/[id]/rotation   -> Zarzadzanie rotacja upraw
/fields/[id]/assign     -> Przenoszenie miedzy gospodarstwami
/farms                  -> Lista gospodarstw (nowe!)
/farms/[id]             -> Detale gospodarstwa + jego pola
```

---

## 7. Integracja LPIS / ARiMR (na podstawie prawdziwych plikow GML)

### 7.1 Analiza Struktury GML z ARiMR

Na podstawie 42 prawdziwych plikow GML od rolnikow (`/dev/GML-files-examples/`).

#### 7.1.1 Konwencja Nazewnictwa Plikow

Format: `{kodProducenta}-PLA-{rok}-{nrWniosku}_{typDanych}_{dataCzas}.gml`

Przyklad: `068973870-PLA-25-0003_uprawy_2025-08-08godz08-17-02.gml`

| Segment | Znaczenie | Przyklad |
|---------|-----------|----------|
| `068973870` | **Numer identyfikacyjny producenta** (9 cyfr, nadawany przez ARiMR) | 068973870 |
| `PLA` | Typ dokumentu: **PLAtnosc** (wniosek o platnosc) | PLA |
| `25` | **Rok kampanii** (rok zlozenia wniosku, 2-cyfrowy) | 25 = 2025 |
| `0003` | **Numer wersji wniosku** (kolejna korekta: 0001, 0002, 0003...) | 0003 = trzecia korekta |
| `uprawy` / `dzialkiReferencyjne` | **Typ eksportu**: uprawy (crops) lub dzialki referencyjne (reference parcels) | uprawy |
| `2025-08-08` | **Data eksportu** (rok-miesiac-dzien) | 8 sierpnia 2025 |
| `godz08-17-02` | **Godzina eksportu** (godziny-minuty-sekundy) | 08:17:02 |

**Uwaga**: Niektore pliki maja nazwe wlasna zamiast kodu producenta (np. `Adam Guzel_uprawy_...`), co oznacza ze klient sam mogl zmienic nazwe pliku. Wewnatrz pliku `<gospodarstwo>` zawsze zawiera prawidlowy identyfikator.

#### 7.1.2 Dwa Typy Plikow GML

**Typ A: `_dzialkiReferencyjne_` (Dzialki Referencyjne)**

XML namespace: `https://www.arimr.gov.pl/lpis/dzialki/referencyjne`

```xml
<dzialkaReferencyjna fid="220106_5.0008.38">
  <geometry>
    <Polygon srsName="EPSG:2180">
      <exterior><LinearRing>
        <posList srsDimension="2">360646.97 684791.76 ...</posList>
      </LinearRing></exterior>
    </Polygon>
  </geometry>
  <gospodarstwo>068297014-PLA-25-0001</gospodarstwo>
  <powierzchnia>19.97</powierzchnia>
</dzialkaReferencyjna>
```

| Pole | Typ | Opis |
|------|-----|------|
| `fid` | string | **ID dzialki referencyjnej** - format: `{TERYT}_{obreb}.{nrDzialki}` np. `220106_5.0008.38` |
| `geometry` | Polygon (EPSG:2180) | Granica dzialki w ukladzie PUWG-1992 |
| `gospodarstwo` | string | Identyfikator wniosku: `{kodProducenta}-PLA-{rok}-{wersja}` |
| `powierzchnia` | float | Powierzchnia dzialki **w hektarach** |

**WAZNE**: `fid` to kod TERYT + obreb + numer dzialki. Np. `220106_5.0008.38` = gmina 220106, obreb 5.0008, dzialka 38.

**Typ B: `_uprawy_` (Uprawy / Crops)**

XML namespace: `https://www.arimr.gov.pl/gospodarstwa/uprawa`

```xml
<uprawa fid="66">
  <geometry>
    <Polygon srsName="EPSG:2180">
      <exterior><LinearRing>
        <posList srsDimension="2">536391.34 542551.72 ...</posList>
      </LinearRing></exterior>
    </Polygon>
  </geometry>
  <gospodarstwo>069639484-PLA-24-0003</gospodarstwo>
  <oznaczenie_uprawy>N</oznaczenie_uprawy>
  <powierzchnia>0.14</powierzchnia>
  <lista_platnosci>ONW_2327, PWD_2327</lista_platnosci>
  <lista_ekoschematow>UprawaRolna: 66, Ekoschemat: E_OPN, ...</lista_ekoschematow>
  <czy_niezgloszona>false</czy_niezgloszona>
  <czy_ekologiczna>false</czy_ekologiczna>
  <roslina_uprawna>ziemniak</roslina_uprawna>
</uprawa>
```

| Pole | Typ | Opis |
|------|-----|------|
| `fid` | int | ID uprawy (numeryczny, unikalny w obrebie wniosku) |
| `geometry` | Polygon (EPSG:2180) | Granica uprawy (czesto sub-polygon dzialki referencyjnej) |
| `gospodarstwo` | string | Identyfikator wniosku |
| `oznaczenie_uprawy` | string | **Litera oznaczajaca uprawe** (A, B, C, D... uzytkownik nadaje) |
| `powierzchnia` | float | Powierzchnia w **hektarach** |
| `lista_platnosci` | string | Kody platnosci rozdzielone przecinkiem: ONW_2327, PWD_2327, UPP_2327, P_BCUK, P_STR, P_PAS |
| `lista_ekoschematow` | string | Ekoschematy: E_OPN, E_USU, E_OBR, E_MPW, E_WSG, E_PN |
| `czy_niezgloszona` | boolean | Czy uprawa niezgloszona (wyjatki) |
| `czy_ekologiczna` | boolean | Czy uprawa ekologiczna |
| `roslina_uprawna` | string | **Nazwa rosliny**: ziemniak, zyto ozime, rzepak ozimy, kukurydza, pszenzyto ozime, pszenica zwyczajna ozima, jeczmien jary, burak cukrowy, groch siewny, TUZ, lucerna mieszancowa |

#### 7.1.3 Kluczowe Odkrycia Techniczne

1. **EPSG:2180 (PUWG-1992)** - Wszystkie wspolrzedne w ukladzie polskim! Trzeba konwertowac na WGS84 (EPSG:4326) do wyswietlania na Mapbox. Potrzebna biblioteka `proj4` / `proj4js`.

2. **posList format**: Wspolrzedne jako pary "X Y" rozdzielone spacjami w formacie `srsDimension="2"`. W EPSG:2180 to [Easting, Northing] a NIE [lat, lng].

3. **Pole vs Uprawa**: Jedna dzialka referencyjna moze zawierac WIELE upraw (jeden polygon dzialki ma kilka sub-polygonow upraw). To kluczowe - rolnik ma np. 20 ha dzialke z 5 roznymi uprawami na niej.

4. **Dane platnosci/ekoschematow**: Bardzo cenne dla modulu compliance/CAP. Mamy pelen obraz jakie dopIaty rolnik pobiera na dane pola.

5. **Wersjonowanie wniosku**: `0001`, `0002`, `0003` to kolejne korekty. Import powinien obslugiwac aktualizacje z nowszej wersji.

6. **`__dart_type_key__`**: Artefakt z aplikacji Dart/Flutter (starszy klient eWniosekPlus?) - nalezy ignorowac w parserze.

### 7.2 Zrodla Danych

- **WMS**: `https://mapy.geoportal.gov.pl/wss/ext/arimr_lpis` (view - warstwy referencyjne)
- **WFS**: vector download dzialek referencyjnych (GML format)
- **Import plikow GML**: Rolnik uploaduje plik wyeksportowany z eWniosekPlus (glowny flow!)

### 7.3 TypeScript Interfaces (z prawdziwych danych GML)

```typescript
// === Import GML ===

interface GmlImportResult {
  gospodarstwo: string;           // "068297014-PLA-25-0001"
  kodProducenta: string;          // "068297014" (extracted)
  rokKampanii: number;            // 2025
  nrWersji: number;               // 1
  dzialki: GmlDzialkaReferencyjna[];
  uprawy: GmlUprawa[];
}

interface GmlDzialkaReferencyjna {
  fid: string;                    // "220106_5.0008.38" (TERYT + obreb + dzialka)
  terytGminy: string;             // "220106" (extracted from fid)
  obreb: string;                  // "5.0008" (extracted from fid)
  nrDzialki: string;              // "38" (extracted from fid)
  powierzchniaHa: number;         // 19.97
  boundaryEpsg2180: number[][];   // Raw coords in EPSG:2180
  boundaryWgs84: GeoPolygon;      // Converted to WGS84 for Mapbox
}

interface GmlUprawa {
  fid: number;                    // 66
  oznaczenie: string;             // "N" (litera uprawy)
  roslinaUprawna: string;         // "ziemniak"
  powierzchniaHa: number;         // 0.14
  czyEkologiczna: boolean;
  czyNiezgloszona: boolean;
  platnosci: string[];            // ["ONW_2327", "PWD_2327"]
  ekoschematy: GmlEkoschemat[];   // parsed from lista_ekoschematow
  boundaryEpsg2180: number[][];
  boundaryWgs84: GeoPolygon;
}

interface GmlEkoschemat {
  uprawaId: number;               // 66
  kod: string;                    // "E_OPN"
}

// === Kody Platnosci (znane z danych) ===
type KodPlatnosci =
  | 'ONW_2327'   // Obszary o naturalnych ograniczeniach
  | 'PWD_2327'   // Platnosc podstawowa
  | 'UPP_2327'   // Uzupelniajaca platnosc podstawowa
  | 'P_BCUK'     // Burak cukrowy
  | 'P_STR'      // Straczki
  | 'P_PAS'      // Platnosc za pastwiska
  ;

// === Kody Ekoschematow (znane z danych) ===
type KodEkoschematu =
  | 'E_OPN'      // Obszary proekologiczne na nizinach
  | 'E_USU'      // Urozmaicona struktura upraw
  | 'E_OBR'      // Obszary biologii rolnej
  | 'E_MPW'      // Mieszanki pasz wielogatunkowe
  | 'E_WSG'      // Warianty siedliskowe i glebowe
  | 'E_PN'       // Platnosc niezwiazana?
  ;
```

### 7.4 Flow Importu (User Journey) - ZAKTUALIZOWANY

```
FLOW A: Import z pliku GML (GLOWNY - bo rolnicy juz maja te pliki!)
1. Rolnik tapnie "Importuj z ARiMR" -> opcje: "Upload pliku GML" / "Szukaj na mapie"
2. Wybiera plik .gml z telefonu/komputera
3. Parser GML -> rozpoznaje typ (dzialkiReferencyjne vs uprawy)
4. Ekran preview: mapa z polygonami + lista dzialek/upraw z nazwami roslin
5. Rolnik zaznacza ktore pola chce zaimportowac (checkboxy)
6. Dla kazdego pola rolnik moze:
   - nadac nazwe wlasna (domyslnie: roslina_uprawna + oznaczenie, np. "Zyto ozime F")
   - wybrac kolor
   - potwierdzic/edytowac granice
7. "Importuj (5 pol)" -> konwersja EPSG:2180 -> WGS84 -> Field entities
8. Pola pojawiaja sie na liscie z ikonami upraw

FLOW B: Wyszukiwanie na mapie WMS (DODATKOWY)
1. Rolnik tapnie "Szukaj na mapie"
2. Mapa centruje sie na lokalizacji GPS
3. Warstwa WMS pokazuje granice dzialek ARiMR na tle satelitarnym
4. Rolnik tapnie dzialke -> popup: ID, area, obreb
5. Multi-select -> pobieranie geometrii z WFS
6. Dalej jak Flow A punkt 6+
```

### 7.5 GML Parser (kluczowy komponent)

```typescript
// infrastructure/external/GmlParser.ts
interface GmlParser {
  parse(gmlContent: string): GmlImportResult;
  // Wewnetrznie:
  // 1. XML parsing (DOMParser w przegladarce / fast-xml-parser w Node)
  // 2. Rozpoznanie typu: namespace "uprawy" vs "dzialkiReferencyjne"
  // 3. Ekstrakcja wszystkich featureMembers
  // 4. posList -> number[][] (EPSG:2180)
  // 5. proj4js konwersja EPSG:2180 -> EPSG:4326 (WGS84)
  // 6. Budowanie GeoJSON Polygon z skonwertowanych wspolrzednych
  // 7. Parsowanie platnosci/ekoschematow (split by ", ")
}
```

### 7.6 Adapter (WFS/WMS - dodatkowy)

```typescript
// infrastructure/external/ArimrLpisAdapter.ts implements LpisDataProvider
interface LpisDataProvider {
  searchByLocation(point: GeoPoint, radiusKm: number): Promise<LpisParcel[]>;
  searchByParcelId(parcelId: string): Promise<LpisParcel | null>;
  searchByCadastralUnit(unit: string): Promise<LpisParcel[]>;
  getParcelBoundary(parcelId: string): Promise<GeoPolygon | null>;
}
```

---

## 8. Strategia Offline

### 8.1 Caching

| Dane | Strategia | Storage | TTL |
|------|-----------|---------|-----|
| Lista pol + metadata | Stale-while-revalidate | IndexedDB | 24h |
| Granice GeoJSON | Cache-first | IndexedDB | 7 dni |
| Tile'e mapy satelitarnej | Cache-first | Cache API | 30 dni |
| Rotacja upraw | Stale-while-revalidate | IndexedDB | 24h |
| Pending mutations | Queue | IndexedDB | Until synced |

### 8.2 Sync Queue

- Offline mutations kolejkowane w IndexedDB
- Background Sync API przetwarza kolejke po powrocie online
- Konflikt: server-wins z powiadomieniem uzytkownika
- Indicator online/offline w UI

---

## 9. Dependencje do Zainstalowania

### packages/web
```
mapbox-gl ^3.3.0
react-map-gl ^7.1.7
@mapbox/mapbox-gl-draw ^1.4.3
@turf/turf ^7.0.0
proj4 ^2.11.0               # EPSG:2180 -> WGS84 konwersja (kluczowe dla GML import!)
@types/proj4                 # TypeScript types
shpjs ^5.0.0
@tmcw/togeojson ^5.8.0
idb ^8.0.0
```

### packages/contexts/farm-management
```
@turf/area ^7.0.0
@turf/centroid ^7.0.0
@turf/boolean-valid ^7.0.0
@turf/kinks ^7.0.0           # Self-intersection detection (z legacy)
fast-xml-parser ^4.3.0       # GML/XML parsing
proj4 ^2.11.0                # Coordinate system transformation
jszip ^3.10.0                # SHP files (are ZIP archives)
csv-parse ^5.5.0             # CSV parsing (z audio: import CSV z doplat)
```

### Env variable
`NEXT_PUBLIC_MAPBOX_TOKEN` w `.env.local`

---

## 10. Fazy Dostarczenia

### FAZA 1 - MVP (Tygodnie 1-4)
**Cel**: Dzialajacy CRUD pol z mapa + gospodarstwa. Zamiana mock danych na Firestore.

- **W1**: Domain entities (Field, Farm, CadastralParcel, FieldFarmAssignment), value objects, events, repository ports + Firestore adapters
- **W2**: Cloud Functions CRUD (fields + farms), FreemiumGuard, instalacja mapbox-gl
- **W3**: FieldMap, FieldDrawTool, AddFieldWizard (rysowanie + basic import GML), 3 widoki listy pol (mapa/tabela/kafelki)
- **W4**: Rozszerzenie detalu pola, CropRotation domain + UI, FarmSelector + FarmAssignmentHistory, Firestore rules/indexes, testy

**Deliverables**: Create/view/edit/delete pol z granicami na mapie, rysowanie granic, **3 widoki (mapa/tabela/kafelki)**, rotacja upraw, **gospodarstwa + przynaleznosc pol**, freemium enforcement

### FAZA 2 - Full (Tygodnie 5-8)
**Cel**: Import GML/LPIS, ULDK, import plikow, zaawansowane filtry, offline basics.

- **W5**: **GML Parser** (EPSG:2180->WGS84), import flow z ARiMR, auto-przypisanie do gospodarstw z kodem producenta
- **W6**: **ULDK integration** (wyszukiwarka hierarchiczna + click na mapie), Import plikow (SHP/KML/CSV), relacja N:M pole<->dzialki ew.
- **W7**: **Zaawansowane filtry** (pH, badania, gosp., uprawa) + **Bulk Actions** (przenies, dodaj uprawe, plan nawozenia), SplitField/MergeFields
- **W8**: **Nazwy formalne** (wersjonowane per rok), audit trail granic, IndexedDB store, tile caching, offline indicators

**Deliverables**: Import GML z ARiMR, **wyszukiwarka ULDK**, file import, **zaawansowane filtry + bulk actions**, split/merge pol, nazwy formalne, basic offline

### FAZA 3 - Premium (Tygodnie 9-12)
**Cel**: Magic importer, AI features, NDVI, zaawansowane spatial queries, polish.

- **W9**: **Magic Importer** (auto-detect format) + **Parser numerow dzialek** z tekstu/zdjec, ManagementZone entity + UI
- **W10**: GeoHash indexing, Sentinel-2 NDVI tiles, **AI boundary detection** (docinanie do granic upraw z satelity), **Click-to-capture** (double click = AI crop boundary)
- **W11**: Dashboard porownawczy pol, CAP compliance checker, notatki z foto, outdoor-optimized theme
- **W12**: Performance optimization, full offline sync, E2E testy, security audit

**Deliverables**: **Magic importer**, parser dzialek, NDVI overlay, **AI boundary detection**, CAP compliance, notatki z foto, robust offline, outdoor UX

---

## 11. Kryteria Sukcesu

1. Rolnik tworzy pole rysujac granice na mapie satelitarnej w < 60 sekund
2. Import z GML (ARiMR) w 3 tapnieciach (upload -> preview -> importuj)
3. **Pole ma poprawna historie przynaleznosci do gospodarstw** (z audio)
4. **Relacja N:M: Pole <-> Dzialki Ewidencyjne dziala poprawnie** (z audio)
5. **3 widoki listy pol: mapa / tabela / kafelki** z zaawansowanym filtrowaniem (z audio)
6. **Bulk actions po selekcji** (przenies, dodaj uprawe, plan nawozenia) (z audio)
7. Lista pol laduje sie w < 1s dla 50 pol; mapa renderuje 500 polygonow @ 60fps
8. Offline: cached dane i tile'e mapy dostepne po pierwszym zaladowaniu
9. Freemium enforcement server-side (3 pola / 50 ha)
10. Kazda zmiana granicy tworzy audit trail revision
11. DDD compliance: cala logika biznesowa w domain layer
12. Test coverage: domain + command handlers >= 90%
13. Touch targets >= 44pt, czytelnosc w sloncu (wysoki kontrast)
14. Rotacja upraw z indykatorami CAP compliance
15. **Wyszukiwarka ULDK z kliknieciem na mapie** (z audio)
16. **Magic importer auto-detektuje format pliku** (z audio)

---

## 12. Ryzyka

| Ryzyko | Prawdopodobienstwo | Wplyw | Mitygacja |
|--------|-------------------|-------|-----------|
| ARiMR WFS downtime/zmiany | Srednie | Wysoki | Cache, retry, manual fallback |
| Mapbox GL bundle size | Niskie | Sredni | Dynamic import, code splitting |
| GeoJSON edge cases | Srednie | Sredni | Turf.js validacja, obsuga self-intersections |
| Freemium bypass | Niskie | Wysoki | Server-side enforcement, nigdy nie ufaj klientowi |
| Firestore spatial queries | Srednie | Sredni | GeoHash composite index, pre-computed bboxes |
| Offline sync conflicts | Srednie | Sredni | Server-wins + user notification |
| Performance 500+ pol | Niskie | Sredni | Paginacja, viewport rendering, clustering |
| **N:M relacja pole<->dzialki ew.** | Srednie | Wysoki | Denormalizacja obu stron, event-driven sync (z audio) |
| **Rotacja gosp. co roku** | Srednie | Sredni | FieldFarmAssignment subcollection, jasny UI (z audio) |
| **ULDK API downtime** | Srednie | Sredni | Cache dzialek, fallback na manual input (z audio) |
| **Magic importer false positive** | Srednie | Niski | Preview przed importem, rollback mozliwy (z audio) |
| **Aktualnosc zdjec Mapbox** | Niskie | Sredni | Sentinel-2 jako backup, data warstwy w UI (z audio) |
| **Multi-context claim desync** | Srednie | Wysoki | team_accounts custom claim moze byc out-of-date po zmianach; force token refresh po accept/remove (zaimpl.) |
| **Duplicate email across account** | Niskie | Sredni | Skan ALL farms in account przy invite + accept; Firestore transaction dla atomowosci (zaimpl.) |
| **Orphaned members after account deletion** | Niskie | Sredni | Cleanup w anonymize flow; hard-delete w purge Phase 3 (zaimpl.) |

---

## 13. Firestore Indexes (do dodania)

```json
{
  "indexes": [
    { "collectionGroup": "fields", "fields": [
      { "fieldPath": "farm_id", "order": "ASCENDING" },
      { "fieldPath": "status", "order": "ASCENDING" },
      { "fieldPath": "name", "order": "ASCENDING" }
    ]},
    { "collectionGroup": "fields", "fields": [
      { "fieldPath": "farm_id", "order": "ASCENDING" },
      { "fieldPath": "updated_at", "order": "DESCENDING" }
    ]},
    { "collectionGroup": "fields", "fields": [
      { "fieldPath": "account_id", "order": "ASCENDING" },
      { "fieldPath": "current_crop_name", "order": "ASCENDING" }
    ]},
    { "collectionGroup": "crop_rotations", "fields": [
      { "fieldPath": "field_id", "order": "ASCENDING" },
      { "fieldPath": "season_year", "order": "DESCENDING" }
    ]},
    { "collectionGroup": "field_assignments", "fields": [
      { "fieldPath": "field_id", "order": "ASCENDING" },
      { "fieldPath": "season_year", "order": "DESCENDING" }
    ]},
    { "collectionGroup": "farms", "fields": [
      { "fieldPath": "account_id", "order": "ASCENDING" },
      { "fieldPath": "status", "order": "ASCENDING" },
      { "fieldPath": "name", "order": "ASCENDING" }
    ]},
    { "collectionGroup": "cadastral_parcels", "fields": [
      { "fieldPath": "teryt_gminy", "order": "ASCENDING" },
      { "fieldPath": "obreb", "order": "ASCENDING" },
      { "fieldPath": "nr_dzialki", "order": "ASCENDING" }
    ]},
    { "collectionGroup": "members", "fields": [
      { "fieldPath": "role", "order": "ASCENDING" },
      { "fieldPath": "joined_at", "order": "ASCENDING" }
    ]},
    { "collectionGroup": "members", "fields": [
      { "fieldPath": "email", "order": "ASCENDING" }
    ]},
    { "collectionGroup": "invitations", "fields": [
      { "fieldPath": "status", "order": "ASCENDING" },
      { "fieldPath": "email", "order": "ASCENDING" }
    ]},
    { "collectionGroup": "invitations", "fields": [
      { "fieldPath": "status", "order": "ASCENDING" },
      { "fieldPath": "expires_at", "order": "ASCENDING" }
    ]}
  ]
}
```

---

## 14. Weryfikacja (Test Plan)

1. **Unit tests**: Domain entities (Field, Farm, CadastralParcel, FieldFarmAssignment, FarmMember, FarmInvitation), value objects, command handlers (jest)
2. **Unit tests GML Parser**: Parsowanie 42 prawdziwych plikow GML z `/dev/GML-files-examples/` - oba typy (uprawy + dzialkiReferencyjne), konwersja EPSG:2180->WGS84
3. **Integration tests**: Firestore repository, LPIS adapter z mock WFS, ULDK adapter
4. **Integration tests Team**: Wszystkie 6 Cloud Functions z teamFunctions.ts - listFarmMembers, inviteFarmMember, removeFarmMember, changeFarmMemberRole, cancelFarmInvitation, acceptFarmInvitation
5. **Unit tests Team walidacje**: Self-invite prevention, unique email across all farms in account, owner role protection, invitation expiry (7 days TTL), email format validation
6. **Integration tests Multi-context**: resolveAccountId() z team_accounts claim, cross-account access, isAccountOwnerOrTeamMember() Firestore rules
7. **Integration tests Account Deletion**: Anonimizacja farm members (display_name, email), invitations (invited_by_name), purge hard-delete members
8. **E2E tests**: AddFieldWizard flow (rysowanie + GML import + ULDK), przenoszenie miedzy gospodarstwami, bulk actions (Playwright)
9. **E2E test import**: Upload prawdziwego GML -> preview -> import -> weryfikacja pol na mapie
10. **E2E test team**: Invite flow (invite -> accept -> verify member), remove member, change role, multi-context switching
11. **Manual QA**: Rysowanie granic na mobile, outdoor testing, 3 widoki listy pol
12. **Build verification**: `npm run build && npm run test && npm run lint`
13. **Performance**: Lighthouse audit, 500-polygon map rendering benchmark, import 50+ pol z GML

---

## 15. Legacy Code Analysis - Zasoby do Reuse

### 15.1 Meteotrack Legacy App (`/dev/Meteotrack_legacy_app_gitlab_repo/`)

Pelna produkcyjna aplikacja z bogatym zestawem komponentow mapowych i field management.

**KLUCZOWE ODKRYCIE**: Legacy app juz uzywa **react-map-gl/mapbox** v7 z `satellite-streets-v11` - dokladnie ten sam stack, ktory wybralismy. To potwierdza nasza decyzje technologiczna i daje nam gotowe wzorce.

#### Backend Geospatial (`libs/backend/geospatial/src/lib/core/geospatial.ts`)
- Klasa `Geospatial extends BaseGeospatial` - 296 linii produkcyjnego kodu
- Konwersje: GeoPoint <-> Position <-> Feature<Point> <-> Point (z obsluga GeoJSON/lat-lng)
- `getBBox2d()`, `transformPolygonBasedOnBBox2D()`, `getCircle()`
- `getDestinationPoint()`, `getBearing()`, `getPathLength()`, `getDistance()`
- `polygonHasSelfIntersections()` - walidacja polygonow via `turf.kinks()`
- `getPolygonDimensions()` - szerokosc/wysokosc polygonu
- **Reuse**: Adaptowac do naszego shared-kernel jako utility functions (nie klasa statyczna)

#### Frontend Map (`libs/frontend/map/src/`)
- **BaseMap** - `react-map-gl/mapbox` wrapper z viewport state, drag control, reuseMaps
- **Config**: `MAP_STYLE = 'mapbox://styles/mapbox/satellite-streets-v11'`, Poland center (52.305, 20.636), zoom 6.5
- **Layer IDs system**: `getMapIds` - centralna konfiguracja nazw sources/layers (78 linii)
- **Layers**:
  - `FarmlandClickDetectionLayer` - invisible fill layer + click handler + selected outline
  - `FarmlandOutlineShapeLayer` - renderowanie granic pol
  - `FarmlandDetectionLayer` - automatyczna detekcja pol
  - `PlotsBoundaryLayer` - granice dzialek (LPIS?)
  - `RasterImageLayer` - NDVI / satellite overlay
  - `HipsometryLayer` - mapa wzniesien
  - `SoilContoursLayer` - kontury glebowe
  - `ShadingLayer` - cieniowanie terenu
- **Utils**: `mapAddLayerIfNotExist()`, `mapAddSourceIfNotExist()`, `mapRemoveLayer()`, `scaleValueWithZoom()`
- **Routes**: AddFarmland, EditFarmland, ImportFarmlands, SamplingMaps*

#### Frontend Farmlands (`libs/frontend/farmlands/src/`)
- **API hooks**: `useFarmlands()` (react-query), `useEditAgroGeometry()`, `useDeleteAgroGeometry()`, `useParcelsIdsInPolygon()`, `usePlotById()`
- **State hooks**: `useSelectedFarmland()`, `useSelectedFarmlandId()`, `useFarmlandCondition()`
- **Components**: `FarmlandListItem`, `FarmlandCheckboxListItem`, `FarmlandsCheckboxListWithLabel`
- **Utils**: `calculateFarmlandArea()` - Turf.js area z polygon/circle support (m2 -> ha)
- **Types**: `AgroFarmlandType`, `FarmlandType`, `AgroGeometryType`, `LegacyFarmlandType` (z weather, condition, phase)

#### Backend Spatial Operations (`libs/backend/spatial-operations/`)
- DTOs: variable fertilization maps, geometry operations
- Enums: operation types, export formats (shapefiles)
- Processing pipeline: shp/geojson I/O

#### Standalone Python Tools
- `standalone/sampling-zones/` - Voronoi-based zone generation, NDVI sampling
- `standalone/spatial-operations/` - Variable-rate fertilization, shapefile conversion
- `standalone/management-zones-processor/` - Zone delineation
- `standalone/variable-rate-seeding-processor/` - VRS map generation

### 15.2 Water Stagnation Analysis (`/dev/water_stagnation_analysis/`)
- Python: Rasterio, GDAL, Folium
- DEM processing, TWI calculation, terrain analysis
- Zone generation from risk calculations
- GeoJSON I/O for field boundaries
- **Reuse**: Pattern na przyszly modul analizy terenu

### 15.3 Fertilizer Prices (`/dev/fertilizer-prices/`)
- Firebase + FastAPI
- Firestore for spatial data
- Mapbox integration
- Regional price maps
- **Reuse**: Wzorzec Firestore + Mapbox + regional data

### 15.4 Co konkretnie reusujemy

| Element | Zrodlo Legacy | Adaptacja do Meteotrack V2 |
|---------|--------------|---------------------------|
| Map base component | `BaseMap` (react-map-gl) | Nowy `FieldMap.tsx` z tym samym patternem |
| Layer architecture | `getMapIds` + layers/ | Nowe layery: `FieldPolygonLayer`, `FieldPopup` |
| Click detection | `FarmlandClickDetectionLayer` | Adaptacja do `FieldClickLayer` |
| Area calculation | `calculateFarmlandArea` | Turf.js area w domain layer |
| Geospatial utils | `Geospatial` class | Pure functions w shared-kernel |
| Polygon validation | `polygonHasSelfIntersections` | Domain value object `FieldBoundary` |
| Viewport config | Poland center, satellite style | Taki sam, ale z Tailwind integration |
| Farmland hooks | `useFarmlands`, `useSelectedFarmland` | `useFields`, `useFieldDetail` z React Query v5 |
| Map utils | `mapAddLayerIfNotExist` etc. | Custom map utilities |
| Outline rendering | `FarmlandOutlineShapeLayer` | `FieldPolygonLayer` z outline mode |

### 15.5 Czego NIE reusujemy (i dlaczego)

- **NestJS + TypeORM backend** -> zamieniamy na Firebase Cloud Functions + Firestore (DDD hexagonal)
- **react-query v3** -> uaktualniamy do TanStack Query v5
- **styled-components** -> zamieniamy na Tailwind CSS (juz w nowym Meteotrack)
- **Postgres spatial** -> Firestore z GeoHash indexing
- **Klasa statyczna Geospatial** -> pure functions (lepsze tree-shaking, testability)

---

## APPENDIX A: Transkrypcja Audio (ZAKONCZONA)

> **Model**: Whisper medium, jezyk: pl
> **Plik zrodlowy**: `/Users/iherszt24/dev/meteotrack/fields-module-initial-spec.m4a`
> **JSON output**: `/tmp/whisper_output/fields-module-initial-spec.json`
> **Status**: ZINTEGROWANE - wszystkie wymagania z nagrania wlaczone do sekcji 3b, 4.2, 4.2b, 4.2c, 5.1, 5.2, 6.2, 6.3, 6.5, 11

### Pelna transkrypcja (verbatim):

Czesc, sluchaj, nagrywam sie, bo chce stworzyc super fajna i konkretna specyfikacje techniczna dla Cloudy Code, zeby mogl zaprojektowac dla mnie kluczowa funkcjonalnosc. Droga wstepu jestesmy firma Meteotrak, start-upem zajmujacym sie wsparciem rolnikow w budowaniu wiekszej rentownosci przez zlozone analizy gleby, analizy satelitarne, geoprzestrzenne, dedykowane doradztwo, w tym nawozowe. Skupiamy sie na rynku polskim i teraz opowiem Ci o module zarzadzania polami, ktore chcialbym zbudowac.

Modul zarzadzania polami jest fundamentem calej platformy. Zacznijmy od tego, ze w gospodarstwach w Polsce istnieje cos takiego jak rzeczywistosc doplatowa. To znaczy, ze rolnicy maja doplaty, ale maja doplaty do 300 hektarow, wiec czesto wieksze gospodarstwa, ktore z naszej perspektywy biznesowej sa tak naprawde jednym duzym gospodarstwem, skladaja sie z kilku, a nawet kilkunastu gospodarstw, bo rolnicy je dziela po to, zeby miec maksymalne doplaty. Cala rodzina tak dziala, wiec musimy w perspektywie pol wiedziec, w ktorym roku do jakiego gospodarstwa dane pole nalezy.

Z takich waznych parametrow pole musi byc nie tylko przyrzadkowane do konta, ale powinno byc przyrzadkowane do gospodarstwa jako podorganizacji. I te pole moze nie byc na stale. Musimy wiedziec, ze w danym roku te pole moze byc u kuzyna, a pozniej wraca do kuzyna drugiego i tak dalej. To jest pierwsza wersja abstrakcji.

Rolnicy posluguja sie wlasnymi nazwami, wiec musimy tez miec nazwe pola, ktora jest nazwa rolnika, ktory bedzie uzywal przy np. komenda glosowych czy tekstowych. Ale oprocz tego nazwy pola moga byc nazwami, ktora ten rolnik ma np. w wniosku o doplaty, albo my tworzac taki wniosek o doplaty bedziemy generowali taka nazwe. Doplaty sa co roku, wiec ta nazwa tez jest cos, co jest wersjonowane, ulega zmianie. W jednym wniosku to bedzie literka AB, a w innym literka Y, albo NW. Tam trzeba sprawdzic, jak tam jest w specyfikacji doplat.

Wiec to jest druga rzecz, to jest taka nazwa formalna do roznego rodzaju wnioskow i ona tez jest zalezna od czasu. Trzecia sprawa, ze pole moze skladac sie z jednej lub wiecej numerow dzialek ewidencyjnych. I to jest bardzo wazna rzecz, bo numery dzialek ewidencyjnych, ktore sie skladaja w takie dzialki rolne, ktore sa tymi polami, to jest bardzo wazna rzecz. Co przy badaniach musimy znac, to musimy znac tez do roznego rodzaju wnioskow, bo to jest taki formalny identyfikator. Numer dzialek ewidencyjnych sklada sie z gmina powiat obreb i numer dzialki. Dlugi numer albo z podzialem na te cztery elementy, czyli gmina powiat obreb, numer dzialki. Tu mamy integracje z ULDK juz zrobiona, wiec trzeba sprawdzic legacy code.

I teraz tak, moze byc tak, ze bedzie jedna duza dzialka ewidencyjna, na ktorej jest wiecej niz jedno pole. Ale tez trzeba pamietac, ze tak sie zdarza i co roku moze byc ten podzial inny. Pole moze sie skladac z wielu dzialek ewidencyjnych i na odwrot jedna dzialka ewidencyjna moze miec w sobie kilka pol. To jest kolejna warstwa abstrakcji.

Oczywiście jak chodzi o powiazania logiczne, to tu mamy troche juz rzeczy, ktore dzisiaj powiedzialem, ale moze byc tak, ze mapy danego poboru czy mapy nawozenia beda skladaly sie z wielu pol. Czyli tu sa relacje pole do mapy, pole do gospodarstwa, pole do konta.

I teraz tak, to jest sama wlasciwosc tych pol, oczywiscie do tych pol jeszcze taka wlasciwoscia sa uprawy. Czyli na wielu polach moze byc ta sama uprawa, traktowana jako jedna, powiedzmy, mapa, ale tez poszczegolne pole to moze byc poszczegolna prawa i moze sie zdarzyc tak, ze na jednym polu moga byc dwie rozne uprawy. No i teraz trzeba sie zastanowic na etapie tworzenia pola, czy nie powinnismy gdzies tam tego tez wykrywac albo miec takiej funkcji dzielenia pola w przypadku, gdy taka sytuacja zajdzie.

Teraz tak, jak mozna tworzyc pola, bo to jest bardzo wazne. No tworzyc pola mozemy przez import z roznego rodzaju systemow do zarzadzania polami. Tutaj warto, zebys zrobil gleBoki research, tez moge Ci takie przykladowe pliki przygotowac. Kolejnym formatem jest plik shape, file, KML, wiec to sa kolejny taki format, ktory musisz umiec obslugiwac. I takim bardzo poporanym, ktory jest dla nas obowiazkowym, to jest plik GML i CSV z wnioskow o doplaty, gdzie wlasnie te pola mozemy sobie importowac i tam tez mamy informacje o uprawach na dany rok.

Problem jest taki, ze ten wniosek o doplaty sie tworzy w maju-czerwcu, czyli tak naprawde w polowie sezonu, wiec mowi o tym co sie dzieje albo co juz sie zadzialo.

I teraz taka wazna rzecz przy imporcie. Oprocz takiego importu z perspektywy, wlasnie gdzies tam okna importu pola, no my na pewno bedziemy, tam mamy w specyfikacji, to sobie zobacz taki import and parse everything app, czyli taki, ze wrzucasz przynajmniej masci pliki, on stara sie zrozumiec co to jest. Wiec taka funkcjonalnosc tez tam dodaj w menu, ze import everything, ale no tez dobrze jest miec import poszczegolnych wlasnie plikow i tutaj w wersji pierwszej to pewnie bedziemy bezpiecznie brali to, co wiemy jaka ma strukture, a w kolejnej no po prostu taki magic, drop box, drop down, drop zone, gdzie wrzucac bedziemy rozne rzeczy, uzytkownik. Bedziemy probowali to jakos sparsowac.

To sa formaty do importu takie najwazniejsze na teraz. No i oczywiscie uzytkownik tez ma opcje szukania takiego, dodawania takiego pola wlasnie po pelnym numerze dzialki. I tez tez mozemy zrobic wyszukiwarke po ULDK, gdzie osoba w sobie najpierw zaczyna do wojewodztwa, potem tam wybiera gmina, wybiera powiat, gmina i potem gmina obreb i numer dzialki i wyszukuje. To tez musimy uwzglednic w opcjach dodawania pol.

No i taki parser podstawy, ktorego juz jedna wersje mamy, to tez trzeba go dodac. Pytanie czy on powinien byc ta czescia tego magic importer everything, bo mamy taka funkcjonalnosc parsera, ktory sobie analizuje zdjecia czy roznorodzaju teksty, no i probuje je zdekodowac na pelne numery dzialek.

Mozesz miec taka opcje, ze importujesz te wszystkie dzialki z funkcja, nie wiem, polacz w jedno pole, jezeli te dzialki na przyklad sa kolo siebie.

To tyle jak chodzi o sam import i takie powiedzmy podstawowe dodawanie dzialek. To co jest bardzo wazne, to to, ze przy dodawaniu uzytkownik powinien miec mozliwosc pomidzienia wybranych pol, albo przyrzadkowania ich do poszczegolnych gospodarstw, jezeli wie, ze cos tam sie zmienia. W przypadku importu z pliku gml, no to jezeli mamy rozne gmle i maja rozne nazwy, w tych nazwach z reguly sa kody producentow, czyli jak mamy rozne nazwy tych gmli, powinnismy je przyrzadkowac do gospodarstw. I w nowych gospodarstwach powinnismy trzymac te kody producentow.

Jezeli nie ma zadnego gospodarstwa, to pewnie go zalozyc z takim kodem i z taka nazwa na razie, a jak nie, to na pewno zapytac juzera, czy powinnismy gdzies tam dodac takie gospodarstwo. To jest bardzo wazna rzecz przy dodawaniu.

No i jak widzi te pole, to oprocz tego, ze moze je pominac, no to powinni nie moc wierzcholki tego pola, tak, tej geometrii edytowac, jak chcesz sobie cos przyciąc, bo cos jest nierowno, albo cos powinno byc docinete precyzyjnie. No i tutaj tez powinni miec opcje na przyklad dzielenia tego pola od razu.

Tutaj daj gwiazdke, ze no musimy wrocic do tej dyskusji do tego, ze algorytm de facto powinien, w ogole powinien, nasz system, teraz my dzialamy nad Mapbox, ale ten widok mapy powinien, nie wiem, powinnismy wybrac system, albo ustawienie Mapboxa taki, zeby te zdjecia byly satelitarne, naprawde aktualne, bo zdarza sie, ze cos dodajemy, a gdzies tam, nie wiem, byl las, nie ma, albo bylo pole, ale teraz jest jakas tam czesc... wylaczona z produkcji. Wiec to tez trzeba miec na uwadze, ze w takiej zaawansowanej formie powinnismy moc miec taka funkcje, docinaj do tych, do roboczych granic pol na przyklad.

Co do jeszcze edycji? Uzytkownik powinien tez miec mozliwosc dodania pola tak bezposrednio na mapie, klikajac w jakies pole, powinnismy zlapac od razu cala powierzchnie, zaznaczyc jakby cala powierzchnie, jak wyglada numera, co to jest. To jest taki numer dzialki pod nia, ewidencyjnej, i drugi raz, klikajac dwukrotnie, to nie wiem, powinien na przyklad dociac do granic, ktore widzi z satelit, ze sa pokryte jedna ubrawą.

I to jest bardzo fajna i mysle, ze bardzo przyda ta funkcjonalnosc, ktora powinnismy miec, wiec tutaj trzeba na pewno mocno zresearchowac ta sprawe.

To jak chodzi teraz o widoki, to tutaj na pewno chcialbym, zebys zaproponowal kilka roznych widokow, jak moglyby wygladac taki interfejs z polami. Na pewno rolnicy lubia to robic wizualnie, wiec pierwszy interfejs to mamy mape z tymi wszystkimi polami. Pytanie, czy kolorystycznie wedlug upraw, czy kolorystycznie wedlug roznych gospodarstw, powinno byc jakies tam wlasnie filtry, pokaz mi wszystkie tam poszczegolne gospodarstwa, pokaz mi pola z dana zasobnoscia. Tak, jezeli tam z danego roku, tak, uwzgledni calkowicie tez ta sezonowosc, bo moze po prostu chodzi o to, zebys mi pokazal pola, gdzie pH jest ponizej 5,5 i wyniki badan sa nie starsze niz, nie wiem, 3 lata, tak. I naleza do Zenka, gospodarstwo Zenek.

Wiec tutaj takie zawalsowanie, filtrowanie powinno byc, ale mysle, ze tez powinien byc widok taki tabelaryczny, albo moze kafelki, miniaturki. No tutaj sie trzeba zastanowic, wiec sprawdzcie, jakie sa dobre praktyki w tej kwestii.

I tak, po takim zaawansowanym filtrowaniu, no to tez powinny byc rozne takie akcje, ktore mozesz wykonac, czyli, nie wiem, stworz, nie wiem, dodaj uprawy na dany sezon, jak juz zaznaczysz tam mnostwo pol, nie wiem, jak te pola maja jakies uprawy, no to, nie wiem, stworz plan naworzenia, nie wiem, wygeneruj wniosek od oplaty, jakies tam takie zbiorowe edycje, czy przenosc do gospodarstwa innego. Wiec tutaj trzeba przemyslec z perspektyw calego systemu, co tam powinno byc, wiec miej to na uwadze, ze tutaj ta filtracja i takie akcje na tej filtracji powinny byc dosc mocne.

Czy sa jakies inne rzeczy? No, w przypadku badan, no, gdy badamy, no to kazde pole moze byc czescia jakiejs mapy poboru i kazde pole w zwiazku z tym moze zawierac sobie zasobnosci, ktore sa tak zwanymi strefami zasobnosci albo punkty jakiejs zasobnosci w obrebie swojego pola, no i ta zasobnosc moze miec byc w roznych siatkach, siatka moze sie zawierac w polu, czesc siatki moze byc miedzy polami. Wiec to tez trzeba miec na uwadze, no to warto tu zostawic, zaparkowac, zeby sie zastanowic jakaś z najlepsza struktura, czy zasobnosc tyczy sie mapy, a dopiero mapa sklada sie z pol, czy zasobnosc czy sie poszczegolnych pol i sklada sie w mape zasobnosci. To moze zaparkujmy jako research tez taki dodatkowy i chyba tyle na ten moment.
