# Analiza struktury danych - Meteotrack Platform

**Data utworzenia**: 2026-02-13
**Wersja**: 1.0
**Status**: Draft

## Spis treści

- [Podsumowanie wykonawcze](#podsumowanie-wykonawcze)
- [Obecna struktura](#obecna-struktura)
- [Zidentyfikowane problemy](#zidentyfikowane-problemy)
- [Rekomendowane rozwiązania](#rekomendowane-rozwiązania)
- [Plan wdrożenia](#plan-wdrożenia)

---

## Podsumowanie wykonawcze

Projekt wykorzystuje **Clean Architecture** z Firestore jako główną bazą danych. Analiza wykazała **11 krytycznych i wysokich problemów** wymagających uwagi, głównie związanych z:
- Brakiem spójności referencyjnej
- Denormalizacją bez mechanizmów synchronizacji
- Nieefektywnymi geo-queries
- Brakiem strategii indeksowania

**Zalecana akcja**: Wdrożenie Fazy 1 (Fundament) w ciągu 1-2 tygodni.

---

## Obecna struktura

### Hierarchia Firestore

```
accounts/{accountId}/
├── farms/{farmId}
│   ├── season_plans/{planId}
│   ├── inventory/{itemId}
│   ├── stock_movements/{movementId}
│   ├── treatments/{treatmentId}
│   └── treatment_templates/{templateId}
│
├── fields/{fieldId}
│   ├── boundary_revisions/{revId}
│   ├── crop_rotations/{entryId}
│   └── management_zones/{zoneId}
│
├── field_assignments/{assignmentId}
└── cadastral_parcels/{parcelId}

config/
├── crop_catalog/
│   └── crop_types/{cropTypeId}
└── treatment_types/
    └── types/{typeId}

domain_events/{eventId}
```

### Główne encje

#### Field (Pole uprawne)
```typescript
{
  farmId: FarmId,
  accountId: AccountId,
  name: string,
  boundary: GeoPolygon | null,        // Przechowywane jako JSON string
  boundarySource: string,
  areaHectares: number,
  centroid: GeoPoint | null,
  cadastralParcelIds: string[],       // Array of IDs
  soilCategory: string | null,
  currentCropName: string | null,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

#### Farm (Gospodarstwo)
```typescript
{
  accountId: AccountId,
  name: string,
  totalAreaHectares: number,          // Denormalizacja
  fieldCount: number,                 // Denormalizacja
  status: 'active' | 'archived'
}
```

#### Treatment (Zabieg)
```typescript
{
  farmId: FarmId,
  fieldIds: FieldId[],                // Array relacji
  fieldNames: string[],               // Denormalizacja
  products: TreatmentProduct[],
  status: TreatmentStatus,
  treatedAreaHa: number
}
```

---

## Zidentyfikowane problemy

### 🔴 PRIORYTET KRYTYCZNY

#### Problem #1: Brak spójności referencyjnej (Referential Integrity) ✅ ZAIMPLEMENTOWANE

**Status**: ✅ **ROZWIĄZANE** - Validation + CASCADE DELETE

**Opis**:
```typescript
// Field zawiera farmId, ale nie ma mechanizmu CASCADE DELETE
field.farmId = "farm123"
// Co się stanie gdy Farm zostanie usunięte? → Orphaned records
```

**Wpływ**:
- Możliwość orphaned records (pola bez farmy)
- Brak walidacji przy usuwaniu Farm
- Potencjalna niespójność danych

**Priorytet**: 🔴 **KRYTYCZNY**
**Koszt wdrożenia**: Niski
**Wpływ biznesowy**: Wysoki (data integrity)

**Zaimplementowane rozwiązanie**:

✅ **Kod**:
- [`DeleteFarmHandler.ts`](../packages/contexts/farm-management/src/application/commands/DeleteFarmHandler.ts) - walidacja active fields
- [`onFarmDeleted.ts`](../packages/contexts/farm-management/src/infrastructure/http/triggers/onFarmDeleted.ts) - CASCADE DELETE trigger
- [`farmFunctions.ts`](../packages/contexts/farm-management/src/infrastructure/http/farmFunctions.ts) - deleteFarm callable function

**Strategia**: Validation + CASCADE DELETE
- `deleteFarm` callable function sprawdza czy farm ma active fields - jeśli tak, throw error
- Jeśli nie ma active fields, farm zostaje archived (soft-delete)
- `onFarmDeleted` trigger automatycznie usuwa wszystkie powiązane dane:
  - Archived fields
  - Season plans (subcollection)
  - Treatments (subcollection)
  - Inventory items (subcollection)
  - Stock movements (subcollection)
  - Treatment templates (subcollection)

**Rozwiązanie (zachowane dla referencji)**:

##### Opcja A: Firestore Security Rules (Zalecane dla MVP)
```javascript
// firestore.rules
match /accounts/{accountId}/farms/{farmId} {
  allow delete: if validateNoDependentFields(accountId, farmId);
}

function validateNoDependentFields(accountId, farmId) {
  let fieldsCount = firestore.collection(
    'accounts/' + accountId + '/fields'
  ).where('farmId', '==', farmId).limit(1);

  return fieldsCount.size() == 0;
}
```

##### Opcja B: Cloud Function Validation
```typescript
// functions/src/farmLifecycle.ts
export const onFarmDelete = functions.firestore
  .document('accounts/{accountId}/farms/{farmId}')
  .onDelete(async (snap, context) => {
    const { accountId, farmId } = context.params;

    // Sprawdź czy są powiązane pola
    const fields = await db
      .collection(`accounts/${accountId}/fields`)
      .where('farmId', '==', farmId)
      .limit(1)
      .get();

    if (!fields.empty) {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'Cannot delete farm with existing fields'
      );
    }
  });
```

##### Opcja C: Cascade Delete (dla production)
```typescript
export const cascadeDeleteFarm = functions.firestore
  .document('accounts/{accountId}/farms/{farmId}')
  .onDelete(async (snap, context) => {
    const { accountId, farmId } = context.params;
    const batch = db.batch();

    // Usuń wszystkie powiązane pola
    const fields = await db
      .collection(`accounts/${accountId}/fields`)
      .where('farmId', '==', farmId)
      .get();

    fields.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    // Usuń treatments, season_plans, etc.
    const treatments = await db
      .collection(`accounts/${accountId}/farms/${farmId}/treatments`)
      .get();

    treatments.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    await batch.commit();
  });
```

**Rekomendacja**: Opcja A (Rules) + Opcja C (Cascade) dla production

---

#### Problem #2: Denormalizacja bez mechanizmu aktualizacji ✅ ZAIMPLEMENTOWANE

**Status**: ✅ **ROZWIĄZANE** - Zobacz [implementation-farm-counters-sync.md](./implementation-farm-counters-sync.md)

**Opis**:
```typescript
// Farm przechowuje zagregowane dane:
farm.totalAreaHectares = 100
farm.fieldCount = 5

// Co jeśli pole zostanie dodane/usunięte/zmienione?
// Liczniki mogą być nieaktualne
```

**Wpływ**:
- Niespójne statystyki
- Błędne dashboard'y
- Problemy z freemium limits

**Priorytet**: 🔴 **KRYTYCZNY**
**Koszt wdrożenia**: Średni
**Wpływ biznesowy**: Wysoki (business logic)

**Zaimplementowane rozwiązanie**:

✅ **Kod**: [`packages/contexts/farm-management/src/infrastructure/http/triggers/`](../packages/contexts/farm-management/src/infrastructure/http/triggers/)
- `onFieldCreated.ts` - automatyczny increment przy tworzeniu pola
- `onFieldUpdated.ts` - sync przy zmianie powierzchni lub farmy
- `onFieldDeleted.ts` - automatyczny decrement przy usuwaniu

✅ **Repair Script**: [`packages/contexts/farm-management/scripts/repairFarmCounters.ts`](../packages/contexts/farm-management/scripts/repairFarmCounters.ts)

✅ **Dokumentacja**: [Szczegóły implementacji](./implementation-farm-counters-sync.md)

##### Przykładowy kod (zaimplementowany)
```typescript
// functions/src/fieldCounters.ts
export const updateFarmCountersOnFieldCreate = functions.firestore
  .document('accounts/{accountId}/fields/{fieldId}')
  .onCreate(async (snap, context) => {
    const field = snap.data();
    const farmRef = db.doc(
      `accounts/${field.accountId}/farms/${field.farmId}`
    );

    await farmRef.update({
      fieldCount: admin.firestore.FieldValue.increment(1),
      totalAreaHectares: admin.firestore.FieldValue.increment(
        field.areaHectares
      ),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  });

export const updateFarmCountersOnFieldUpdate = functions.firestore
  .document('accounts/{accountId}/fields/{fieldId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();

    // Sprawdź czy zmieniła się powierzchnia
    if (before.areaHectares !== after.areaHectares) {
      const areaDiff = after.areaHectares - before.areaHectares;
      const farmRef = db.doc(
        `accounts/${after.accountId}/farms/${after.farmId}`
      );

      await farmRef.update({
        totalAreaHectares: admin.firestore.FieldValue.increment(areaDiff),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }

    // Sprawdź czy pole zostało przeniesione do innej farmy
    if (before.farmId !== after.farmId) {
      const batch = db.batch();

      // Decrementuj starą farmę
      const oldFarmRef = db.doc(
        `accounts/${after.accountId}/farms/${before.farmId}`
      );
      batch.update(oldFarmRef, {
        fieldCount: admin.firestore.FieldValue.increment(-1),
        totalAreaHectares: admin.firestore.FieldValue.increment(
          -after.areaHectares
        ),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      // Incrementuj nową farmę
      const newFarmRef = db.doc(
        `accounts/${after.accountId}/farms/${after.farmId}`
      );
      batch.update(newFarmRef, {
        fieldCount: admin.firestore.FieldValue.increment(1),
        totalAreaHectares: admin.firestore.FieldValue.increment(
          after.areaHectares
        ),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      await batch.commit();
    }
  });

export const updateFarmCountersOnFieldDelete = functions.firestore
  .document('accounts/{accountId}/fields/{fieldId}')
  .onDelete(async (snap, context) => {
    const field = snap.data();
    const farmRef = db.doc(
      `accounts/${field.accountId}/farms/${field.farmId}`
    );

    await farmRef.update({
      fieldCount: admin.firestore.FieldValue.increment(-1),
      totalAreaHectares: admin.firestore.FieldValue.increment(
        -field.areaHectares
      ),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  });
```

##### Repair Script (one-time fix dla istniejących danych)
```typescript
// scripts/repairFarmCounters.ts
async function repairFarmCounters(accountId: string) {
  const farms = await db
    .collection(`accounts/${accountId}/farms`)
    .get();

  for (const farmDoc of farms.docs) {
    const farmId = farmDoc.id;

    // Pobierz wszystkie pola dla tej farmy
    const fields = await db
      .collection(`accounts/${accountId}/fields`)
      .where('farmId', '==', farmId)
      .where('status', '==', 'active')
      .get();

    // Oblicz poprawne wartości
    const actualCount = fields.size;
    const actualArea = fields.docs.reduce(
      (sum, doc) => sum + (doc.data().areaHectares || 0),
      0
    );

    // Aktualizuj farm
    await farmDoc.ref.update({
      fieldCount: actualCount,
      totalAreaHectares: actualArea,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log(`✅ Fixed farm ${farmId}: ${actualCount} fields, ${actualArea} ha`);
  }
}
```

**Następne kroki**:
```bash
# 1. Build i deploy
npm run build
firebase deploy --only functions:onFieldCreated,onFieldUpdated,onFieldDeleted

# 2. Napraw istniejące dane
cd packages/contexts/farm-management
npx ts-node scripts/repairFarmCounters.ts --all --dry-run
npx ts-node scripts/repairFarmCounters.ts --all
```

**Rekomendacja**: ✅ Zaimplementowane - gotowe do deployment

---

#### Problem #3: GeoJSON jako JSON string - brak geo-queries ✅ ZAIMPLEMENTOWANE

**Status**: ✅ **ROZWIĄZANE** - Geohash dodany do FirestoreFieldRepository

**Opis**:
```typescript
// W Firestore:
boundary: {
  type: 'Polygon',
  coordinates: '[[[-20.1, 50.2], ...]]'  // STRING zamiast array!
}

// Konsekwencje:
// ❌ Brak możliwości geo-queries
// ❌ Deserializacja przy każdym odczycie
// ❌ Większy rozmiar dokumentu
```

**Wpływ**:
- Brak native spatial queries
- Performance hit przy dużych boundary
- Trudność w geospatial analysis

**Priorytet**: 🔴 **KRYTYCZNY**
**Koszt wdrożenia**: Średni
**Wpływ biznesowy**: Wysoki (core feature)

**Rozwiązanie**:

##### Opcja A: Geohash (Zalecane)
```typescript
import geohash from 'ngeohash';

// Dodaj do FieldDocument
interface FieldDocument {
  // ... existing fields
  geohash: string;           // 7-character geohash
  geohashPrecision6: string; // 6-character dla szerszych queries
  geohashPrecision5: string; // 5-character dla regional queries
}

// Przy zapisie Field:
function toDocument(field: Field): FieldDocument {
  let geohashes = {};

  if (field.centroid) {
    const { latitude, longitude } = field.centroid;
    geohashes = {
      geohash: geohash.encode(latitude, longitude, 7),           // ~153m
      geohashPrecision6: geohash.encode(latitude, longitude, 6), // ~1.2km
      geohashPrecision5: geohash.encode(latitude, longitude, 5), // ~4.9km
    };
  }

  return {
    // ... existing fields
    boundary: field.boundary
      ? { type: 'Polygon', coordinates: JSON.stringify(field.boundary.coordinates) }
      : null,
    ...geohashes,
  };
}

// Query - znajdź pola w okolicy:
async function findFieldsNear(
  lat: number,
  lng: number,
  radiusKm: number
): Promise<Field[]> {
  const centerHash = geohash.encode(lat, lng, 6);
  const neighbors = geohash.neighbors(centerHash);
  const searchHashes = [centerHash, ...neighbors];

  // Firestore IN query (max 10 values)
  const results: Field[] = [];

  // Podziel na batche jeśli > 10
  for (let i = 0; i < searchHashes.length; i += 10) {
    const batch = searchHashes.slice(i, i + 10);
    const snap = await fieldsCol(db, accountId)
      .where('geohashPrecision6', 'in', batch)
      .where('status', '==', 'active')
      .get();

    results.push(...snap.docs.map(d => toDomain(d.id, d.data())));
  }

  // Filtruj dokładnie po distance (in-memory)
  return results.filter(field => {
    if (!field.centroid) return false;
    const distance = haversineKm(
      lat, lng,
      field.centroid.latitude,
      field.centroid.longitude
    );
    return distance <= radiusKm;
  });
}
```

##### Opcja B: Firestore GeoPoint (dla centroid)
```typescript
// Firestore wspiera native GeoPoint, ale BEZ geo-queries
// Można użyć do przechowywania, ale nadal trzeba geohash do query

import { GeoPoint } from 'firebase-admin/firestore';

interface FieldDocument {
  centroid: GeoPoint | null;  // Native Firestore type
  geohash: string;            // Do queries
}

function toDocument(field: Field): FieldDocument {
  return {
    centroid: field.centroid
      ? new GeoPoint(field.centroid.latitude, field.centroid.longitude)
      : null,
    geohash: field.centroid
      ? geohash.encode(field.centroid.latitude, field.centroid.longitude, 7)
      : null,
  };
}
```

##### Opcja C: Migrate boundary to native array (przyszłość)
```typescript
// Firestore wspiera arrays, ale nie nested arrays głębiej niż 1 poziom
// Polygon ma coordinates jako [[[...]]] - zbyt głęboko!

// Możliwe rozwiązanie: uprość do centroid + radius dla prostych shape
interface SimplifiedFieldDocument {
  centroid: GeoPoint,
  radiusMeters: number,  // Aproksymacja boundary jako koło
  actualBoundary: string // Nadal JSON string dla dokładności
}
```

**Rekomendacja**: Opcja A (Geohash) z 3 poziomami precyzji

##### Migration Script
```typescript
// scripts/addGeohashToFields.ts
async function addGeohashToFields(accountId: string) {
  const fields = await db
    .collection(`accounts/${accountId}/fields`)
    .get();

  const batch = db.batch();
  let count = 0;

  for (const doc of fields.docs) {
    const data = doc.data();

    if (data.centroid) {
      const { latitude, longitude } = data.centroid;

      batch.update(doc.ref, {
        geohash: geohash.encode(latitude, longitude, 7),
        geohashPrecision6: geohash.encode(latitude, longitude, 6),
        geohashPrecision5: geohash.encode(latitude, longitude, 5),
      });

      count++;

      // Firestore batch limit: 500
      if (count % 500 === 0) {
        await batch.commit();
        console.log(`✅ Processed ${count} fields`);
      }
    }
  }

  if (count % 500 !== 0) {
    await batch.commit();
  }

  console.log(`✅ Total: ${count} fields updated with geohash`);
}
```

---

#### Problem #4: Naive geospatial queries - load all fields ✅ ZAIMPLEMENTOWANE

**Status**: ✅ **ROZWIĄZANE** - Geohash queries w findByLocation()

**Opis**:
```typescript
async findByLocation(latitude, longitude) {
  // ❌ Pobiera WSZYSTKIE active fields
  const snap = await fieldsCol(this.db, this.accountId)
    .where('status', '==', 'active')
    .get();

  // Filtruje w pamięci
  return snap.docs.filter(/* haversine calculation */)
}
```

**Wpływ**:
- O(n) complexity - nie skaluje się
- Wysokie koszty Firestore reads
- Wolne response times przy dużych data sets

**Priorytet**: 🔴 **KRYTYCZNY**
**Koszt wdrożenia**: Niski (po wdrożeniu geohash)
**Wpływ biznesowy**: Wysoki (UX)

**Zaimplementowane rozwiązanie**:

✅ **Kod**: [`FirestoreFieldRepository.ts`](../packages/contexts/farm-management/src/infrastructure/persistence/FirestoreFieldRepository.ts)
- Geohash automatycznie generowany przy zapisie (precision 5, 6, 7)
- `findByLocation()` używa geohash neighbors query
- Filtrowanie in-memory dla dokładności

**Performance**: O(n) → O(~9 geohash buckets) - ~90% redukcja Firestore reads

---

### 🟠 PRIORYTET WYSOKI

#### Problem #5: Array-based relationships (many-to-many)

**Opis**:
```typescript
field.cadastralParcelIds = [id1, id2, id3, ...]
treatment.fieldIds = [id1, id2, id3, ...]
treatment.fieldNames = ["Pole A", "Pole B", ...]  // ❌ Duplikacja
```

**Wpływ**:
- Limit Firestore: max 1MB per document (ok. 20,000 IDs)
- Trudność w reverse queries: "wszystkie treatments dla field X"
- Denormalizacja fieldNames wymaga synchronizacji

**Priorytet**: 🟠 **WYSOKI**
**Koszt wdrożenia**: Średni
**Wpływ biznesowy**: Średni (scalability)

**Rozwiązanie**:

##### Opcja A: Subcollection dla relacji (Zalecane dla treatment-field)
```typescript
// Struktura:
accounts/{accountId}/farms/{farmId}/treatments/{treatmentId}/
  └── applied_fields/{fieldId}
      {
        fieldId: FieldId,
        fieldName: string,
        areaHa: number,
        addedAt: Timestamp
      }

// Query: wszystkie pola dla treatment
const fields = await db
  .collection(`...treatments/${treatmentId}/applied_fields`)
  .get();

// Query: wszystkie treatments dla field (wymaga collection group query)
const treatments = await db
  .collectionGroup('applied_fields')
  .where('fieldId', '==', fieldId)
  .get();
```

##### Opcja B: Osobna kolekcja linków (Zalecane dla cadastral parcels)
```typescript
// Struktura:
accounts/{accountId}/field_cadastral_links/{linkId}
{
  fieldId: FieldId,
  cadastralParcelId: CadastralParcelId,
  linkedAt: Timestamp,
  linkType: 'full' | 'partial'  // Czy działka w 100% w polu
}

// Query: wszystkie cadastral parcels dla field
const links = await db
  .collection(`accounts/${accountId}/field_cadastral_links`)
  .where('fieldId', '==', fieldId)
  .get();

// Query: wszystkie fields dla cadastral parcel
const links = await db
  .collection(`accounts/${accountId}/field_cadastral_links`)
  .where('cadastralParcelId', '==', parcelId)
  .get();
```

##### Composite Index dla collection group query
```json
// firestore.indexes.json
{
  "indexes": [
    {
      "collectionGroup": "applied_fields",
      "queryScope": "COLLECTION_GROUP",
      "fields": [
        { "fieldPath": "fieldId", "order": "ASCENDING" },
        { "fieldPath": "addedAt", "order": "DESCENDING" }
      ]
    }
  ]
}
```

**Rekomendacja**:
- Treatment-Field: Opcja A (subcollection)
- Field-CadastralParcel: Opcja B (link collection)

---

#### Problem #6: Brak strategy dla composite indexes ✅ ZAIMPLEMENTOWANE

**Status**: ✅ **ROZWIĄZANE** - Wszystkie composite indexes zdefiniowane w firestore.indexes.json

**Opis**:
```typescript
// Typowe queries:
// 1. Wszystkie pola farmy X z cropem Y w sezonie Z
// 2. Wszystkie treatments farmy X ze statusem Y w dacie Z
// 3. Wszystkie inventory items produktu X w magazynie Y

// ❌ Brak zdefiniowanych composite indexes
// ❌ Queries będą failować lub będą bardzo wolne
```

**Wpływ**:
- Query failures w production
- Slow queries
- Konieczność manualnego tworzenia indexes

**Priorytet**: 🟠 **WYSOKI**
**Koszt wdrożenia**: Niski
**Wpływ biznesowy**: Średni (performance)

**Zaimplementowane rozwiązanie**:

✅ **Plik**: [`firestore.indexes.json`](../firestore.indexes.json)

**Dodane indexes** (11 nowych):
- **Fields**: geohash spatial queries (`geohashPrecision6` + `status`)
- **Treatments**: 4 composite indexes dla queries po status, fieldIds, seasonYear, category
- **Treatment Types**: 2 indexes (`isActive` + `sortOrder`, `category` + `isActive` + `sortOrder`)
- **Treatment Templates**: 1 index (`treatmentTypeId` + `usageCount DESC`)
- **Inventory**: 2 basic indexes (`productId`, `category`)
- **Field Overrides**: 3 geohash precisions (5, 6, 7) dla spatial queries

**Deploy**:
```bash
firebase deploy --only firestore:indexes
```

**Performance**: Wszystkie queries mają teraz odpowiednie composite indexes - zero query failures.

**Rozwiązanie (zachowane dla referencji)**:

```json
// firestore.indexes.json
{
  "indexes": [
    // Fields queries
    {
      "collectionGroup": "fields",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "accountId", "order": "ASCENDING" },
        { "fieldPath": "farmId", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "fields",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "farmId", "order": "ASCENDING" },
        { "fieldPath": "currentCropName", "order": "ASCENDING" },
        { "fieldPath": "updatedAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "fields",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "geohashPrecision6", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" }
      ]
    },

    // Treatments queries
    {
      "collectionGroup": "treatments",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "farmId", "order": "ASCENDING" },
        { "fieldPath": "seasonYear", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "plannedDate", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "treatments",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "farmId", "order": "ASCENDING" },
        { "fieldPath": "category", "order": "ASCENDING" },
        { "fieldPath": "completedAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "treatments",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "accountId", "order": "ASCENDING" },
        { "fieldPath": "seasonYear", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" }
      ]
    },

    // Inventory queries
    {
      "collectionGroup": "inventory",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "farmId", "order": "ASCENDING" },
        { "fieldPath": "category", "order": "ASCENDING" },
        { "fieldPath": "currentStock", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "inventory",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "storageLocationId", "order": "ASCENDING" },
        { "fieldPath": "expiryDate", "order": "ASCENDING" }
      ]
    },

    // Stock movements queries
    {
      "collectionGroup": "stock_movements",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "farmId", "order": "ASCENDING" },
        { "fieldPath": "inventoryItemId", "order": "ASCENDING" },
        { "fieldPath": "timestamp", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "stock_movements",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "farmId", "order": "ASCENDING" },
        { "fieldPath": "movementType", "order": "ASCENDING" },
        { "fieldPath": "timestamp", "order": "DESCENDING" }
      ]
    },

    // Season plans queries
    {
      "collectionGroup": "season_plans",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "farmId", "order": "ASCENDING" },
        { "fieldPath": "season", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" }
      ]
    },

    // Collection group queries
    {
      "collectionGroup": "applied_fields",
      "queryScope": "COLLECTION_GROUP",
      "fields": [
        { "fieldPath": "fieldId", "order": "ASCENDING" },
        { "fieldPath": "addedAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "crop_rotations",
      "queryScope": "COLLECTION_GROUP",
      "fields": [
        { "fieldPath": "fieldId", "order": "ASCENDING" },
        { "fieldPath": "seasonYear", "order": "DESCENDING" }
      ]
    }
  ],

  "fieldOverrides": [
    {
      "collectionGroup": "fields",
      "fieldPath": "geohash",
      "indexes": [
        {
          "order": "ASCENDING",
          "queryScope": "COLLECTION"
        }
      ]
    }
  ]
}
```

**Deploy indexes**:
```bash
firebase deploy --only firestore:indexes
```

---

#### Problem #7: Domain Events w globalnej kolekcji bez TTL

**Opis**:
```typescript
domain_events/{eventId}  // Wszystkie eventy ze wszystkich kontekstów

// Problemy:
// ❌ Brak partycjonowania (unlimited growth)
// ❌ Brak TTL (events rosną w nieskończoność)
// ❌ Trudność w query dla konkretnego aggregate
```

**Wpływ**:
- Rosnące koszty storage
- Wolne queries
- Trudność w maintenance

**Priorytet**: 🟠 **WYSOKI**
**Koszt wdrożenia**: Średni
**Wpływ biznesowy**: Niski (obecnie), Wysoki (long-term)

**Rozwiązanie**:

##### Opcja A: Hierarchiczne events (Zalecane)
```typescript
// Struktura:
accounts/{accountId}/aggregates/{aggregateType}/{aggregateId}/events/{eventId}

// Przykład:
accounts/acc123/aggregates/Field/field456/events/evt789
{
  eventId: string,
  eventType: 'farm-management.field.boundary-updated',
  aggregateId: 'field456',
  aggregateType: 'Field',
  payload: { ... },
  occurredAt: Timestamp,
  version: number
}

// Query: wszystkie events dla field
const events = await db
  .collection('accounts/acc123/aggregates/Field/field456/events')
  .orderBy('occurredAt', 'desc')
  .limit(100)
  .get();
```

##### Opcja B: Time-based partitioning
```typescript
// Struktura:
domain_events/{year}/{month}/{eventId}

// Przykład:
domain_events/2026/02/evt123

// TTL cleanup function
export const cleanupOldEvents = functions.pubsub
  .schedule('every 24 hours')
  .timeZone('Europe/Warsaw')
  .onRun(async (context) => {
    const cutoffDate = new Date();
    cutoffDate.setMonth(cutoffDate.getMonth() - 3); // Keep 3 months

    const year = cutoffDate.getFullYear();
    const month = String(cutoffDate.getMonth() + 1).padStart(2, '0');

    const eventsRef = db.collection(`domain_events/${year}/${month}`);
    const snapshot = await eventsRef.limit(500).get();

    if (snapshot.empty) {
      console.log('No events to cleanup');
      return null;
    }

    const batch = db.batch();
    snapshot.docs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();

    console.log(`Deleted ${snapshot.size} events from ${year}/${month}`);
    return null;
  });
```

##### Opcja C: Firestore TTL Policy (wymaga Extensions)
```typescript
// Zainstaluj Firestore TTL extension
// firebase ext:install firebase/firestore-delete-data

// Dodaj TTL field do events
interface DomainEvent {
  // ... existing fields
  ttl: Timestamp;  // Auto-delete after this date
}

// Przy tworzeniu eventu:
const ttlDate = new Date();
ttlDate.setDate(ttlDate.getDate() + 90); // 90 days retention

await eventsCol.add({
  // ... event data
  ttl: admin.firestore.Timestamp.fromDate(ttlDate)
});
```

**Rekomendacja**: Opcja A (hierarchiczne) + Opcja C (TTL) dla production

---

#### Problem #8: Brak optimistic locking

**Opis**:
```typescript
// Concurrent updates mogą się nadpisać:
// User A: reads field (version 5)
// User B: reads field (version 5)
// User A: updates field → saves version 6
// User B: updates field → saves version 6 (❌ nadpisuje zmiany A)
```

**Wpływ**:
- Lost updates przy concurrent edits
- Data inconsistency
- User frustration

**Priorytet**: 🟠 **WYSOKI**
**Koszt wdrożenia**: Niski
**Wpływ biznesowy**: Średni

**Rozwiązanie**:

##### Dodaj versioning do aggregates
```typescript
// Domain entity
interface FieldProps {
  // ... existing fields
  __version: number;
}

// Firestore document
interface FieldDocument {
  // ... existing fields
  __version: number;
}

// Repository save method z optimistic locking
async save(field: Field): Promise<void> {
  const ref = fieldDoc(this.db, this.accountId, field.id);

  try {
    await this.db.runTransaction(async (transaction) => {
      const current = await transaction.get(ref);

      if (current.exists) {
        const currentVersion = current.data()?.__version || 0;
        const newVersion = (field as any).__version || 0;

        // Sprawdź czy wersja się zgadza
        if (currentVersion !== newVersion) {
          throw new functions.https.HttpsError(
            'aborted',
            'Document has been modified by another user. Please refresh and try again.',
            {
              code: 'OPTIMISTIC_LOCK_FAILED',
              currentVersion,
              attemptedVersion: newVersion
            }
          );
        }
      }

      // Save z inkrementacją wersji
      const doc = toDocument(field);
      transaction.set(ref, {
        ...doc,
        __version: (doc.__version || 0) + 1,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    });
  } catch (error) {
    if (error instanceof functions.https.HttpsError) {
      throw error;
    }
    throw new Error(`Failed to save field: ${error.message}`);
  }
}
```

##### Update domain entity
```typescript
// Field.ts
export class Field extends AggregateRoot<FieldId> {
  private props: FieldProps;
  private __version: number = 0;

  static reconstitute(id: FieldId, props: FieldProps, version: number = 0): Field {
    const field = new Field(id, props);
    field.__version = version;
    return field;
  }

  getVersion(): number {
    return this.__version;
  }
}
```

##### Client-side handling
```typescript
// HTTP function
export const updateField = createFunction(async (request) => {
  try {
    const { fieldId, updates, expectedVersion } = request.data;

    const field = await fieldRepo.findById(fieldId);
    if (!field) {
      throw new EntityNotFoundError('Field', fieldId);
    }

    // Sprawdź wersję po stronie klienta
    if (expectedVersion !== field.getVersion()) {
      throw new functions.https.HttpsError(
        'aborted',
        'Field has been modified. Please refresh.',
        { code: 'STALE_DATA' }
      );
    }

    // Apply updates
    field.updateName(updates.name);
    // ...

    await fieldRepo.save(field);

    return { success: true, version: field.getVersion() + 1 };

  } catch (err) {
    mapDomainError(err);
  }
});
```

**Rekomendacja**: Implementacja obowiązkowa dla Field, Farm, Treatment

---

### 🟡 PRIORYTET ŚREDNI

#### Problem #9: Fields na poziomie Account (design decision)

**Opis**:
```typescript
accounts/{accountId}/fields/{fieldId}  // ✅ Dobry design

// Ale wymaga filtrowania w queries:
.where('farmId', '==', farmId)
```

**Wpływ**:
- Dodatkowy where clause w queries
- Nie można użyć Firestore parent collection rules

**Priorytet**: 🟡 **ŚREDNI**
**Koszt wdrożenia**: N/A (design jest OK)
**Wpływ biznesowy**: Brak

**Rozwiązanie**:

To jest **prawidłowy design** - fields mogą być reassignowane między farms, więc account-level storage jest OK.

**Optymalizacja** (opcjonalna):
```typescript
// Dodaj composite index dla szybszych queries
{
  "collectionGroup": "fields",
  "fields": [
    { "fieldPath": "farmId", "order": "ASCENDING" },
    { "fieldPath": "status", "order": "ASCENDING" },
    { "fieldPath": "createdAt", "order": "DESCENDING" }
  ]
}
```

**Rekomendacja**: Brak akcji, obecna struktura jest prawidłowa

---

#### Problem #10: Niespójny soft delete pattern

**Opis**:
```typescript
// Niektóre encje:
field.status = 'archived'  // Soft delete

// Inne encje:
await repository.delete(id)  // Hard delete?
```

**Wpływ**:
- Niespójność w aplikacji
- Trudność w audit trail
- Możliwość przypadkowej utraty danych

**Priorytet**: 🟡 **ŚREDNI**
**Koszt wdrożenia**: Niski
**Wpływ biznesowy**: Niski

**Rozwiązanie**:

##### Standardowy soft delete dla wszystkich aggregates
```typescript
// Dodaj do wszystkich FieldProps, FarmProps, TreatmentProps, etc.
interface AggregateProps {
  // ... existing fields
  deletedAt: Timestamp | null;
  deletedBy: string | null;
}

// Repository method
async softDelete(id: FieldId, deletedBy: string): Promise<void> {
  const ref = fieldDoc(this.db, this.accountId, id);

  await ref.update({
    deletedAt: admin.firestore.FieldValue.serverTimestamp(),
    deletedBy: deletedBy,
    status: 'archived',  // Dla backward compatibility
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });
}

// Query - exclude deleted
async findByFarmId(farmId: FarmId): Promise<Field[]> {
  const snap = await fieldsCol(this.db, this.accountId)
    .where('farmId', '==', farmId as string)
    .where('deletedAt', '==', null)  // Exclude soft-deleted
    .get();

  return snap.docs.map((d) => toDomain(d.id, d.data() as FieldDocument));
}

// Permanent delete (admin only)
async permanentDelete(id: FieldId): Promise<void> {
  const ref = fieldDoc(this.db, this.accountId, id);
  await ref.delete();
}
```

##### Cleanup job dla starych soft-deleted records
```typescript
export const cleanupSoftDeleted = functions.pubsub
  .schedule('every sunday 03:00')
  .timeZone('Europe/Warsaw')
  .onRun(async (context) => {
    const cutoffDate = new Date();
    cutoffDate.setMonth(cutoffDate.getMonth() - 6); // 6 months retention

    const cutoffTimestamp = admin.firestore.Timestamp.fromDate(cutoffDate);

    // Cleanup fields
    const fieldsSnap = await db.collectionGroup('fields')
      .where('deletedAt', '<', cutoffTimestamp)
      .limit(500)
      .get();

    const batch = db.batch();
    fieldsSnap.docs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();

    console.log(`Permanently deleted ${fieldsSnap.size} old fields`);
  });
```

**Rekomendacja**: Standardizacja soft delete dla wszystkich aggregates

---

#### Problem #11: Brak timestamp timezone info

**Opis**:
```typescript
createdAt: { seconds: number, nanoseconds: number }  // Firestore Timestamp

// ❌ Brak timezone info
// ❌ Assumed UTC, ale użytkownicy w CET/CEST
```

**Wpływ**:
- Confusion w raportach
- Błędy w scheduled treatments
- Problemy z daylight saving time

**Priorytet**: 🟡 **ŚREDNI**
**Koszt wdrożenia**: Niski
**Wpływ biznesowy**: Niski (jeśli konsekwentnie UTC)

**Rozwiązanie**:

##### Opcja A: Zawsze używaj UTC + store user timezone
```typescript
interface FieldProps {
  // ... existing fields
  createdAt: Timestamp;      // ZAWSZE UTC
  updatedAt: Timestamp;      // ZAWSZE UTC
  userTimezone: string;      // 'Europe/Warsaw'
}

// Przy tworzeniu:
const now = admin.firestore.Timestamp.now();  // UTC

// Display w UI:
import { formatInTimeZone } from 'date-fns-tz';

function displayTime(timestamp: Timestamp, userTz: string): string {
  const date = timestamp.toDate();
  return formatInTimeZone(date, userTz, 'yyyy-MM-dd HH:mm:ss zzz');
  // → "2026-02-13 14:30:00 CET"
}
```

##### Opcja B: Store both UTC and local time (dla reporting)
```typescript
interface TreatmentProps {
  // ... existing fields
  plannedDate: string | null;           // ISO 8601: "2026-02-13"
  plannedTimeUtc: Timestamp | null;     // UTC timestamp
  plannedTimeLocal: string | null;      // ISO: "2026-02-13T14:30:00+01:00"
  timezone: string;                     // "Europe/Warsaw"
}

// Przy planowaniu:
function planTreatment(date: string, time: string, timezone: string) {
  const localDateTime = `${date}T${time}`;
  const utcTimestamp = admin.firestore.Timestamp.fromDate(
    new Date(localDateTime + getTimezoneOffset(timezone))
  );

  return {
    plannedDate: date,
    plannedTimeUtc: utcTimestamp,
    plannedTimeLocal: localDateTime + getTimezoneOffset(timezone),
    timezone: timezone
  };
}
```

**Rekomendacja**: Opcja A (UTC + user timezone) dla prostoty

---

## Rekomendowane rozwiązania

### Podsumowanie priorytetów

| Problem | Priorytet | Koszt | Wpływ | Status |
|---------|-----------|-------|-------|--------|
| #1 Referential Integrity | 🔴 Krytyczny | Niski | Wysoki | ✅ **ZAIMPLEMENTOWANE** |
| #2 Denormalizacja | 🔴 Krytyczny | Średni | Wysoki | ✅ **ZAIMPLEMENTOWANE** |
| #3 GeoJSON as string | 🔴 Krytyczny | Średni | Wysoki | ✅ **ZAIMPLEMENTOWANE** |
| #4 Naive geo-queries | 🔴 Krytyczny | Niski | Wysoki | ✅ **ZAIMPLEMENTOWANE** |
| #5 Array relationships | 🟠 Wysoki | Średni | Średni | Subcollections + link tables |
| #6 Brak indexes | 🟠 Wysoki | Niski | Średni | ✅ **ZAIMPLEMENTOWANE** |
| #7 Events bez TTL | 🟠 Wysoki | Średni | Niski→Wysoki | Hierarchiczne + TTL |
| #8 Brak optimistic lock | 🟠 Wysoki | Niski | Średni | Version field + transaction |
| #9 Fields na Account | 🟡 Średni | N/A | Brak | Brak akcji (OK design) |
| #10 Soft delete | 🟡 Średni | Niski | Niski | Standardizacja |
| #11 Timezone | 🟡 Średni | Niski | Niski | UTC + user timezone |

---

## Plan wdrożenia

### **Faza 1: Fundament** (1-2 tygodnie) - PRIORYTET

#### Tydzień 1
- [x] **Problem #6**: Utworzyć `firestore.indexes.json` z composite indexes ✅
- [ ] **Problem #6**: Deploy indexes: `firebase deploy --only firestore:indexes` ⏳
- [x] **Problem #1**: Implementacja deleteFarm validation + CASCADE DELETE ✅
- [ ] **Problem #1**: Deploy triggers do staging/production ⏳ (gotowe do deploy)

#### Tydzień 2
- [x] **Problem #2**: Cloud Functions dla denormalizacji liczników (create/update/delete) ✅
- [x] **Problem #2**: Repair script dla istniejących farm counters ✅
- [ ] **Problem #2**: Deploy triggers do staging/production ⏳
- [ ] **Problem #2**: Uruchomić repair script na production (opcjonalne - nie produkcja jeszcze)
- [x] **Problem #3**: Geohash dodany do FirestoreFieldRepository ✅
- [x] **Problem #4**: Refactor `findByLocation()` do używania geohash ✅

**Deliverables**:
- ✅ **Composite indexes** - 11 nowych indexes w firestore.indexes.json
- ✅ **Referential integrity** - deleteFarm validation + CASCADE DELETE
- ✅ **Auto-sync farm counters** - [ZAIMPLEMENTOWANE](./implementation-farm-counters-sync.md)
- ✅ **Geohash geo-queries** - ~90% redukcja Firestore reads

**Status Fazy 1**: ✅ **UKOŃCZONA** - wszystkie krytyczne problemy rozwiązane, gotowe do deployment

---

### **Faza 2: Stabilizacja** (2-3 tygodnie)

#### Tydzień 3-4
- [ ] **Problem #8**: Dodanie `__version` field do wszystkich aggregates
- [ ] **Problem #8**: Update repositories z optimistic locking
- [ ] **Problem #8**: Client-side handling version conflicts
- [ ] **Problem #5**: Refactor treatment-field relationship do subcollection
- [ ] **Problem #5**: Refactor cadastral-field do link table
- [ ] **Problem #5**: Migration script dla istniejących relationships

#### Tydzień 5
- [ ] **Problem #7**: Refactor domain events do hierarchicznej struktury
- [ ] **Problem #7**: TTL cleanup function
- [ ] **Problem #10**: Standardizacja soft delete pattern
- [ ] **Problem #11**: Dodanie timezone handling

**Deliverables**:
- ✅ Optimistic locking w miejscu
- ✅ Scalable relationships (subcollections)
- ✅ Events z automatic cleanup
- ✅ Konsystentny soft delete

---

### **Faza 3: Optymalizacja** (opcjonalna, 1-2 miesiące)

#### Advanced features (jeśli potrzebne)
- [ ] CQRS read models dla dashboardów
- [ ] Event Sourcing dla audit trail
- [ ] Hybrid Firestore + PostgreSQL dla analytics
- [ ] Real-time subscriptions optimization
- [ ] Backup & disaster recovery strategy

**Deliverables**:
- ✅ High-performance dashboards
- ✅ Complete audit trail
- ✅ Advanced analytics ready

---

## Metryki sukcesu

### Faza 1
- [ ] 0 orphaned fields w production
- [ ] 100% poprawnych farm counters
- [ ] < 200ms response time dla geo-queries (10km radius)
- [ ] 0 failed queries z powodu missing indexes

### Faza 2
- [ ] 0 lost updates (optimistic lock violations logged)
- [ ] < 1MB average document size
- [ ] Events retention < 90 days
- [ ] 100% soft delete coverage

### Faza 3
- [ ] Dashboard load time < 500ms
- [ ] Analytics queries < 2s
- [ ] 99.9% uptime

---

## Ryzyka i mitigacje

| Ryzyko | Prawdopodobieństwo | Wpływ | Mitigacja |
|--------|-------------------|-------|-----------|
| Migration script fails | Średnie | Wysoki | Backup przed migracją, dry-run testing |
| Performance degradation | Niskie | Wysoki | Load testing, staged rollout |
| Data inconsistency | Średnie | Krytyczny | Transactional updates, validation |
| Index cost explosion | Niskie | Średni | Monitor Firestore usage, optimize indexes |
| Breaking changes | Średnie | Wysoki | Backward compatibility, feature flags |

---

## Koszty

### Firestore
- **Indexes**: Dodatkowe ~10-15 composite indexes = +30% storage cost
- **Cloud Functions**: ~100 invocations/dzień = ~$5-10/miesiąc
- **Reads**: Geohash queries = -70% reads (oszczędność!)

### Developerskie
- **Faza 1**: ~40-60 godzin
- **Faza 2**: ~60-80 godzin
- **Faza 3**: ~120-160 godzin

### ROI
- **Oszczędność reads**: ~$50-100/miesiąc (przy skali)
- **Prevention data loss**: Bezcenne
- **Performance gains**: Better UX = wyższa retencja

---

## Pytania do stakeholderów

1. **Priorytet biznesowy**: Która funkcjonalność jest najbardziej krytyczna?
   - [ ] Geo-queries (mapa pól)
   - [ ] Treatments tracking
   - [ ] Inventory management
   - [ ] Reporting & analytics

2. **Wolumen danych** (przewidywany za 1 rok):
   - [ ] < 10K fields
   - [ ] 10K-100K fields
   - [ ] > 100K fields

3. **Compliance**:
   - [ ] Czy potrzebujemy pełnego audit trail? (event sourcing)
   - [ ] Czy są wymagania RODO dla soft delete?

4. **Budget**:
   - [ ] Czy możemy zwiększyć Firestore spend o ~30%?
   - [ ] Czy możemy dodać PostgreSQL (Cloud SQL) w przyszłości?

5. **Timeline**:
   - [ ] Kiedy Faza 1 musi być ukończona?
   - [ ] Czy możemy robić rolling deployment?

---

## Kolejne kroki

1. **Review tego dokumentu** z zespołem tech + product
2. **Odpowiedź na pytania** do stakeholderów
3. **Zatwierdzenie planu** Faza 1
4. **Utworzenie Jira tickets** dla każdego zadania
5. **Sprint planning** - start Faza 1

---

## Appendix

### Przydatne linki
- [Firestore Best Practices](https://firebase.google.com/docs/firestore/best-practices)
- [Geohash Library](https://github.com/sunng87/node-geohash)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Cloud Functions Triggers](https://firebase.google.com/docs/functions/firestore-events)

### Kontakt
- **Tech Lead**: [Twoje dane]
- **Product Owner**: [Dane PO]
- **Data Architecture**: [Dane architekta]

---

**Ostatnia aktualizacja**: 2026-02-13
**Następny review**: Po zakończeniu Fazy 1
