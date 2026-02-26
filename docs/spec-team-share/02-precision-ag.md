# #5 Precision Agriculture - Planowanie Nawozenia (Szkola Poznanska)

> **Status**: CORE MODULE COMPLETE (backend + frontend + testy); roadmap: VRA/VRS, Plans PRO, event publishing
> **Priorytet**: P1 - Kluczowy modul revenue (Plany PRO, VRA Generator)
> **Bounded Context**: `precision-ag` (`packages/contexts/precision-ag/`)
> **Package**: `@meteotrack/ctx-precision-ag`
> **Platforma**: Web (primary) + Mobile iOS/Android (secondary)
> **Aplikacje**: #5 Fertilization Plans, #17 VRA Generator, #21 Fertilization Editor, #22 Plans PRO
> **Pliki zrodlowe**: ~30 plikow `.ts`

---

## 1. Zakres modulu

Modul `precision-ag` implementuje **planowanie nawozenia fosforowo-potasowo-magnezowego** wg metodyki Szkoly Poznanskiej (Szczepaniak-Grzebisz). Odpowiada za:

- Tworzenie planow nawozenia per pole/sezon
- Obliczanie dawek P2O5, K2O, MgO na podstawie 12-krokowego algorytmu
- Obsluge dwoch metod laboratoryjnych: Egner i Mehlich M3
- Korekte dawek na podstawie wynikow badan gleby (probki polowe)
- Uwzglednienie nawozow mineralnych i organicznych juz zastosowanych
- Klasyfikacje potrzeb wapnowania (CaO)
- Udostepnianie danych referencyjnych (uprawy, nawozy, tabele graniczne)

### Granica odpowiedzialnosci

| Odpowiada precision-ag | Odpowiada inny context |
|------------------------|------------------------|
| Algorytm Szkoly Poznanskiej | Geometria pola (farm-management) |
| Plan nawozenia (CRUD + obliczenia) | Pobor probek glebowych (sampling) |
| Dane referencyjne upraw/nawozow | Zarzadzanie kontem/farmami (iam, farm-management) |
| Dawki P2O5, K2O, MgO, CaO | Eksport VRA/VRS do maszyn (przyszlosc) |
| Klasyfikacja potrzeb wapnowania | Korekty pogodowe (przyszlosc) |

---

## 2. Algorytm Szkoly Poznanskiej (12 krokow)

Algorytm wykonywany jest **oddzielnie dla kazdego skladnika** (P2O5, K2O, MgO) oraz **oddzielnie dla kazdej probki glebowej** na polu.

### 2.1 Kroki obliczeniowe

| Krok | Nazwa | Wzor | Opis |
|------|-------|------|------|
| 1 | Pobranie bazowe | `uptake = crop.total[nutrient] * plannedYield` | Pobranie calkowite (plon glowny + uboczny) x planowany plon [t/ha] |
| 2 | Korekta plonowa | `uptakeCorrected = uptake * (1 + yieldCorrectionPercent / 100)` | Korekta procentowa plonu (rolnik moze dostosowac +/- %) |
| 3 | Straty naturalne | `naturalLosses = lookup(soilCategory)` | Straty wg kategorii agronomicznej gleby (np. srednia: P2O5=2, K2O=20, MgO=10 kg/ha) |
| 4 | Zapotrzebowanie calkowite | `totalDemand = uptakeCorrected + naturalLosses` | Suma skorygowanego pobrania i strat naturalnych |
| 5 | Doplyw naturalny | `naturalInflow = lookup(soilCategory)` | Doplyw z gleby wg kategorii (np. srednia: P2O5=10, K2O=25, MgO=14 kg/ha) |
| 6 | Doplyw z nawozow | `fertilizerInflow = mineral(dose * %/100) + organic(dose * % * utilization)` | Suma doplywu z nawozow mineralnych i organicznych (z uwzglednieniem wspolczynnika wykorzystania) |
| 7 | Doplyw calkowity | `totalInflow = naturalInflow + fertilizerInflow` | Suma doplywow z gleby i z nawozow |
| 8 | Liczba graniczna | `boundaryNumber = referenceTable[labMethod][soilCategory]` | Wartosc referencyjna dla metody laboratoryjnej i kategorii gleby (uzywamy klasy `srednia`) |
| 9 | Delta | `delta = sampleValue - boundaryNumber` | Roznica miedzy wynikiem badania a liczba graniczna |
| 10 | Korekta glebowa (%) | `soilCorrectionPercent = clamp(-delta * 5, -50, +50)` | Procentowa korekta dawki, ograniczona do [-50%, +50%] |
| 11 | Dawka przed korekta | `doseBeforeCorrection = max(0, totalDemand - totalInflow)` | Dawka bazowa = zapotrzebowanie minus doplyw (minimum 0) |
| 12 | Dawka koncowa | `doseFinal = max(0, doseBeforeCorrection * (1 + soilCorrectionPercent / 100))` | Dawka finalna po korekcie glebowej |

### 2.2 Podsumowanie polowe

Po obliczeniu dawek per probka, `fieldSummary` to **srednia arytmetyczna** dawek koncowych ze wszystkich probek:

```
fieldSummary.P2O5 = avg(sample[i].P2O5.doseFinal)
fieldSummary.K2O  = avg(sample[i].K2O.doseFinal)
fieldSummary.MgO  = avg(sample[i].MgO.doseFinal)
fieldSummary.CaO  = avg(sample[i].limingDose * 1000)   // t/ha -> kg/ha
```

### 2.3 Klasyfikacja potrzeb wapnowania

Odrębny algorytm: na podstawie `pH` probki i `soilCategory` wyznaczana jest:
- Klasyfikacja: `konieczne | potrzebne | wskazane | ograniczone | zbedne`
- Dawka CaO [t/ha]: wg tabeli (patrz sekcja 5.6)

---

## 3. Model domenowy

### 3.1 FertilizationPlan (glowna struktura danych)

> **Uwaga**: Nie jest formalnym AggregateRoot (brak klasy bazowej). Jest glowna struktura danych przechowywana w Firestore.

```typescript
interface FertilizationPlanData {
  id: string;
  accountId: string;
  farmId: string;
  fieldId: string;
  season: string;                              // np. "2025/2026"
  labMethod: 'egner' | 'mehlich_m3';
  crop: string;                                // id uprawy, np. "pszenica_ozima"
  plannedYield: number;                        // t/ha
  yieldCorrections: { P: number; K: number; Mg: number };  // % korekty
  soilCategory: AgronomicSoilCategory;
  samples: SoilSampleInput[];
  mineralFertilizers: MineralFertilizerInput[];
  organicFertilizers: OrganicFertilizerInput[];
  calculations: SampleCalculationResult[];
  fieldSummary: FieldSummary | null;
  limingRequirement: LimingClassification | null;
  status: 'draft' | 'calculated' | 'approved' | 'archived';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### 3.2 NutrientCalcData (wynik obliczen per probka, per skladnik)

```typescript
interface NutrientCalcData {
  uptake: number;              // Krok 1: pobranie bazowe
  uptakeCorrected: number;     // Krok 2: pobranie po korekcie plonowej
  naturalLosses: number;       // Krok 3: straty naturalne
  totalDemand: number;         // Krok 4: zapotrzebowanie calkowite
  naturalInflow: number;       // Krok 5: doplyw naturalny
  fertilizerInflow: number;    // Krok 6: doplyw z nawozow
  totalInflow: number;         // Krok 7: doplyw calkowity
  boundaryNumber: number;      // Krok 8: liczba graniczna
  delta: number;               // Krok 9: delta
  soilCorrectionPercent: number; // Krok 10: korekta glebowa %
  doseBeforeCorrection: number;  // Krok 11: dawka przed korekta
  doseFinal: number;             // Krok 12: dawka koncowa
}
```

### 3.3 Typy pomocnicze

```typescript
type AgronomicSoilCategory = 'bardzo_lekka' | 'lekka' | 'srednia' | 'ciezka';
type LabMethod = 'egner' | 'mehlich_m3';
type Nutrient = 'P2O5' | 'K2O' | 'MgO';
type LimingNeed = 'konieczne' | 'potrzebne' | 'wskazane' | 'ograniczone' | 'zbedne';
type ContentClass = 'bardzo_niska' | 'niska' | 'srednia' | 'wysoka' | 'bardzo_wysoka';
```

### 3.4 Eventy domenowe (zdefiniowane, NIE publikowane)

```typescript
interface PlanCreatedEvent {
  eventType: 'precision-ag.plan.created';
  planId: string; accountId: string; fieldId: string; season: string; crop: string;
}

interface PlanCalculatedEvent {
  eventType: 'precision-ag.plan.calculated';
  planId: string; fieldSummary: { P2O5: number; K2O: number; MgO: number; CaO: number };
}

interface PlanApprovedEvent {
  eventType: 'precision-ag.plan.approved';
  planId: string; approvedBy: string;
}
```

### 3.5 Bledy domenowe

| Klasa | Kod | Opis |
|-------|-----|------|
| `InvalidSoilSampleError` | `INVALID_SOIL_SAMPLE` | Niepoprawne dane probki glebowej |
| `UnsupportedCropError` | `UNSUPPORTED_CROP` | Uprawa nie jest w bazie referencyjnej |
| `UnsupportedLabMethodError` | `UNSUPPORTED_LAB_METHOD` | Nieobslugiwana metoda laboratoryjna |
| `PlanNotFoundError` | `PLAN_NOT_FOUND` | Plan nawozenia nie znaleziony |
| `PlanNotDraftError` | `PLAN_NOT_DRAFT` | Plan nie jest w statusie draft/calculated (nie mozna modyfikowac) |

Wszystkie dziedzicza po `DomainError` z `@meteotrack/shared-kernel`.

---

## 4. Struktura katalogow

```
packages/contexts/precision-ag/src/
  domain/
    errors/                   index.ts (5 klas bledow)
    events/                   index.ts (3 eventy + union type)
    ports/
      driven/                 FertilizationPlanRepository.ts (repository port + typy danych)
      driving/                index.ts (command/query interfaces)
    reference-data/
      types.ts                AgronomicSoilCategory, LabMethod, Nutrient
      crop-nutrient-uptake.ts 20 upraw z pobraniem P2O5/K2O/MgO
      natural-losses.ts       Straty naturalne per soilCategory
      natural-inflow.ts       Doplyw naturalny per soilCategory
      boundary-numbers-egner.ts  Liczby graniczne Egner (P, K, Mg)
      boundary-numbers-mehlich.ts Liczby graniczne Mehlich M3 (P, K, Mg)
      organic-fertilizers.ts  7 typow nawozow organicznych
      liming-tables.ts        Tabele potrzeb wapnowania (pH x soilCategory)
      conversion-factors.ts   Wspolczynniki przeliczeniowe (P2O5<->P, K2O<->K, etc.)
    services/
      PoznanCalculationEngine.ts  Glowny silnik obliczeniowy (12 krokow)

  application/
    commands/
      CreatePlanHandler.ts
      AddSamplesToPlanHandler.ts
      CalculatePlanHandler.ts
      UpdateAssumptionsHandler.ts
      ApprovePlanHandler.ts
    queries/
      GetPlanHandler.ts
      ListPlansHandler.ts
      GetAvailableCropsHandler.ts

  infrastructure/
    persistence/
      FirestorePlanRepository.ts  Implementacja repository (Firestore)
      collections.ts              Nazwy kolekcji
    http/
      planFunctions.ts            Cloud Functions: CRUD planow
      calculationFunctions.ts     Cloud Functions: probki + obliczenia
      referenceFunctions.ts       Cloud Functions: uprawy + dane referencyjne
      helpers.ts                  Auth, resolveAccountId, mapDomainError

  index.ts                        Eksporty publiczne (barrel file)
```

---

## 5. Dane referencyjne

### 5.1 Uprawy (CROP_NUTRIENT_UPTAKE) - 20 pozycji

| ID | Nazwa PL | Lisciasta? | P2O5 total | K2O total | MgO total |
|----|----------|------------|-----------|----------|----------|
| `pszenica_ozima` | Pszenica ozima | Nie | 10.8 | 18.5 | 3.5 |
| `pszenica_jara` | Pszenica jara | Nie | 10.5 | 16.5 | 3.3 |
| `jeczmien_ozimy` | Jeczmien ozimy | Nie | 10.5 | 20.5 | 3.5 |
| `jeczmien_jary` | Jeczmien jary | Nie | 10.3 | 18.5 | 3.3 |
| `rzepak_ozimy` | Rzepak ozimy | Nie | 23.5 | 40.0 | 8.5 |
| `kukurydza_ziarno` | Kukurydza na ziarno | Nie | 11.3 | 22.5 | 6.5 |
| `kukurydza_kiszonka` | Kukurydza na kiszonke | Tak | 1.5 | 4.5 | 1.0 |
| `zyto` | Zyto | Nie | 10.5 | 19.5 | 3.3 |
| `owies` | Owies | Nie | 10.5 | 23.5 | 3.5 |
| `pszenzyto` | Pszenzyto | Nie | 10.5 | 19.5 | 3.3 |
| `burak_cukrowy` | Burak cukrowy | Tak | 2.5 | 9.5 | 3.0 |
| `ziemniak` | Ziemniak | Tak | 1.8 | 8.0 | 1.0 |
| `groch` | Groch | Nie | 14.0 | 27.0 | 5.0 |
| `bobik` | Bobik | Nie | 15.5 | 35.0 | 7.0 |
| `soja` | Soja | Nie | 17.0 | 27.0 | 8.0 |
| `slonecznik` | Slonecznik | Nie | 19.0 | 50.0 | 12.0 |
| `len` | Len | Nie | 18.0 | 24.0 | 9.0 |
| `lucerna` | Lucerna | Tak | 5.5 | 25.0 | 3.0 |
| `trawa_na_siano` | Trawa na siano | Tak | 3.0 | 20.0 | 2.5 |
| `gorczyca` | Gorczyca | Nie | 22.0 | 35.0 | 8.0 |

Wartosci w **kg skladnika na 1 tone plonu** (plon glowny + uboczny). Dla upraw lisciastych (`isLeafy: true`) byProduct = 0.

### 5.2 Straty naturalne (NATURAL_LOSSES) [kg/ha/rok]

| Kategoria gleby | P2O5 | K2O | MgO |
|----------------|------|-----|-----|
| bardzo_lekka | 4.0 | 30.0 | 15.0 |
| lekka | 3.0 | 25.0 | 12.0 |
| srednia | 2.0 | 20.0 | 10.0 |
| ciezka | 1.0 | 15.0 | 8.0 |

### 5.3 Doplyw naturalny (NATURAL_INFLOW) [kg/ha/rok]

| Kategoria gleby | P2O5 | K2O | MgO |
|----------------|------|-----|-----|
| bardzo_lekka | 5.0 | 15.0 | 8.0 |
| lekka | 8.0 | 20.0 | 10.0 |
| srednia | 10.0 | 25.0 | 14.0 |
| ciezka | 12.0 | 30.0 | 18.0 |

### 5.4 Liczby graniczne - metoda Egner [mg/100g gleby]

**Fosfor (P2O5)**:

| Kategoria | bardzo_niska | niska | **srednia** | wysoka |
|-----------|-------------|-------|-----------|--------|
| bardzo_lekka | 2.0 | 5.0 | **10.0** | 15.0 |
| lekka | 3.0 | 8.0 | **13.0** | 18.0 |
| srednia | 5.0 | 10.0 | **15.0** | 20.0 |
| ciezka | 6.0 | 12.0 | **18.0** | 25.0 |

**Potas (K2O)**:

| Kategoria | bardzo_niska | niska | **srednia** | wysoka |
|-----------|-------------|-------|-----------|--------|
| bardzo_lekka | 3.0 | 7.0 | **12.0** | 18.0 |
| lekka | 4.0 | 9.0 | **15.0** | 21.0 |
| srednia | 5.0 | 12.0 | **18.0** | 25.0 |
| ciezka | 7.0 | 15.0 | **21.0** | 30.0 |

**Magnez (Mg)**:

| Kategoria | bardzo_niska | niska | **srednia** | wysoka |
|-----------|-------------|-------|-----------|--------|
| bardzo_lekka | 1.0 | 2.0 | **4.0** | 6.0 |
| lekka | 1.5 | 3.0 | **5.0** | 7.0 |
| srednia | 2.0 | 4.0 | **6.0** | 9.0 |
| ciezka | 3.0 | 5.0 | **8.0** | 11.0 |

> **Uwaga**: Algorytm uzywa wartosci z klasy `srednia` jako `boundaryNumber` (krok 8). Klasy sluza do klasyfikacji zasobnosci gleby (`getContentClass()`).

### 5.5 Liczby graniczne - metoda Mehlich M3 [mg/kg gleby]

**Fosfor (P)**:

| Kategoria | bardzo_niska | niska | **srednia** | wysoka |
|-----------|-------------|-------|-----------|--------|
| bardzo_lekka | 15 | 30 | **60** | 90 |
| lekka | 20 | 45 | **80** | 120 |
| srednia | 25 | 55 | **100** | 150 |
| ciezka | 30 | 65 | **120** | 180 |

**Potas (K)**:

| Kategoria | bardzo_niska | niska | **srednia** | wysoka |
|-----------|-------------|-------|-----------|--------|
| bardzo_lekka | 30 | 60 | **120** | 180 |
| lekka | 40 | 80 | **150** | 220 |
| srednia | 50 | 100 | **180** | 260 |
| ciezka | 60 | 130 | **220** | 320 |

**Magnez (Mg)**:

| Kategoria | bardzo_niska | niska | **srednia** | wysoka |
|-----------|-------------|-------|-----------|--------|
| bardzo_lekka | 15 | 30 | **60** | 90 |
| lekka | 20 | 45 | **80** | 120 |
| srednia | 30 | 60 | **100** | 150 |
| ciezka | 40 | 80 | **130** | 190 |

### 5.6 Tabele potrzeb wapnowania (pH x soilCategory -> CaO t/ha)

| Kategoria gleby | pH < X: Konieczne | Potrzebne | Wskazane | Ograniczone | Zbedne |
|----------------|-------------------|-----------|----------|-------------|--------|
| bardzo_lekka | < 4.0 -> 1.5 t | 4.0-4.5 -> 1.0 t | 4.5-5.0 -> 0.5 t | 5.0-5.5 -> 0 | >= 5.5 -> 0 |
| lekka | < 4.5 -> 2.0 t | 4.5-5.0 -> 1.5 t | 5.0-5.5 -> 1.0 t | 5.5-6.0 -> 0 | >= 6.0 -> 0 |
| srednia | < 5.0 -> 3.0 t | 5.0-5.5 -> 2.0 t | 5.5-6.0 -> 1.5 t | 6.0-6.5 -> 0 | >= 6.5 -> 0 |
| ciezka | < 5.5 -> 3.5 t | 5.5-6.0 -> 2.5 t | 6.0-6.5 -> 2.0 t | 6.5-7.0 -> 0 | >= 7.0 -> 0 |

### 5.7 Nawozy organiczne (ORGANIC_FERTILIZERS) - 7 typow

| ID | Nazwa | Jednostka | N | P2O5 | K2O | MgO | CaO | Wyk. N | Wyk. P2O5 | Wyk. K2O | Wyk. MgO |
|----|-------|-----------|---|------|-----|-----|-----|--------|-----------|----------|----------|
| obornik_bydlecy | Obornik bydlecy | t | 5.0 | 3.0 | 6.0 | 1.5 | 4.0 | 25% | 30% | 60% | 40% |
| obornik_swinki | Obornik swinski | t | 6.0 | 4.5 | 4.5 | 1.0 | 3.0 | 30% | 35% | 65% | 40% |
| gnojowica_bydleca | Gnojowica bydleca | m3 | 2.5 | 1.0 | 4.0 | 0.5 | 1.5 | 40% | 50% | 80% | 50% |
| gnojowica_swinska | Gnojowica swinska | m3 | 4.0 | 2.5 | 2.0 | 0.5 | 1.0 | 50% | 55% | 85% | 50% |
| pomiot_kurzy | Pomiot kurzy | t | 15.0 | 15.0 | 8.0 | 3.0 | 10.0 | 50% | 45% | 70% | 50% |
| kompost | Kompost | t | 8.0 | 4.0 | 5.0 | 2.0 | 6.0 | 10% | 20% | 40% | 30% |
| sloma_pszeniczna | Sloma pszeniczna (przyoranie) | t | 5.0 | 2.0 | 10.0 | 1.0 | 3.0 | 15% | 30% | 70% | 30% |

Kolumny N/P2O5/K2O/MgO/CaO to **zawartosc w kg na jednostke**. Kolumny "Wyk." to **wspolczynnik wykorzystania w 1. roku** (0-1).

### 5.8 Wspolczynniki przeliczeniowe (CONVERSION_FACTORS)

| Przeliczenie | Wspolczynnik |
|-------------|-------------|
| P2O5 -> P | 0.4364 |
| P -> P2O5 | 2.2914 |
| K2O -> K | 0.8302 |
| K -> K2O | 1.2046 |
| MgO -> Mg | 0.6032 |
| Mg -> MgO | 1.6583 |
| CaO -> Ca | 0.7147 |
| Ca -> CaO | 1.3992 |
| SO3 -> S | 0.4005 |
| S -> SO3 | 2.4969 |

---

## 6. Warstwa aplikacji (Use cases)

### 6.1 Komendy (Commands)

| Handler | Dane wejsciowe | Opis |
|---------|----------------|------|
| `CreatePlanHandler` | accountId, farmId, fieldId, season, crop, plannedYield, labMethod, soilCategory | Tworzy nowy plan w statusie `draft` |
| `AddSamplesToPlanHandler` | accountId, planId, samples[] | Dodaje probki glebowe do planu (plan musi byc `draft`) |
| `CalculatePlanHandler` | accountId, planId | Uruchamia algorytm Szkoly Poznanskiej, zapisuje wyniki, zmienia status na `calculated` |
| `UpdateAssumptionsHandler` | accountId, planId, plannedYield?, yieldCorrections?, mineralFertilizers?, organicFertilizers? | Aktualizuje zalozenia planu (plan wraca do `draft`) |
| `ApprovePlanHandler` | accountId, planId | Zatwierdza plan (status -> `approved`) |

### 6.2 Zapytania (Queries)

| Handler | Dane wejsciowe | Opis |
|---------|----------------|------|
| `GetPlanHandler` | accountId, planId | Pobiera pojedynczy plan nawozenia z wszystkimi danymi |
| `ListPlansHandler` | accountId, farmId?, fieldId?, season? | Lista planow z filtrami |
| `GetAvailableCropsHandler` | (brak) | Zwraca liste 20 upraw (id, name, isLeafy) |

### 6.3 Cykl zycia planu

```
[draft] --addSamples--> [draft] --calculate--> [calculated] --approve--> [approved]
                                                     |
                                         --updateAssumptions--> [draft] (powrot)
```

Plan w statusie `approved` nie moze byc modyfikowany. Brak handlera do `archive` (TODO).

---

## 7. API - Cloud Functions (Firebase onCall)

Wszystkie funkcje: `region: europe-west1`, wymagaja autentykacji (`requireAuth`).

### 7.1 Lista endpointow

| # | Nazwa funkcji | Typ | Opis |
|---|--------------|-----|------|
| 1 | `createFertilizationPlan` | Command | Tworzy nowy plan nawozenia |
| 2 | `getFertilizationPlan` | Query | Pobiera plan po ID |
| 3 | `listFertilizationPlans` | Query | Lista planow z filtrami (farmId, fieldId, season) |
| 4 | `updatePlanAssumptions` | Command | Aktualizuje zalozenia (plon, korekty, nawozy) |
| 5 | `approveFertilizationPlan` | Command | Zatwierdza plan |
| 6 | `addSamplesToPlan` | Command | Dodaje probki glebowe do planu |
| 7 | `calculateFertilizationPlan` | Command | Uruchamia obliczenia Szkoly Poznanskiej |
| 8 | `getAvailableCrops` | Query | Lista dostepnych upraw |
| 9 | `getReferenceData` | Query | Dane referencyjne nawozow organicznych |

### 7.2 Sygnatury

```typescript
// planFunctions.ts
createFertilizationPlan({
  fieldId: string, farmId: string, season: string,
  crop: string, plannedYield: number, labMethod: string, soilCategory: string
}) -> { planId: string }

getFertilizationPlan({ planId: string }) -> { plan: FertilizationPlanData }

listFertilizationPlans({
  farmId?: string, fieldId?: string, season?: string
}) -> { plans: FertilizationPlanData[] }

updatePlanAssumptions({
  planId: string, plannedYield?: number,
  yieldCorrections?: { P: number, K: number, Mg: number },
  mineralFertilizers?: MineralFertilizerInput[],
  organicFertilizers?: OrganicFertilizerInput[]
}) -> { plan: FertilizationPlanData }

approveFertilizationPlan({ planId: string }) -> { success: true }

// calculationFunctions.ts
addSamplesToPlan({
  planId: string,
  samples: Array<{ id: string, P: number, K: number, Mg: number, pH: number, soilCategory: string }>
}) -> { success: true }

calculateFertilizationPlan({ planId: string }) -> { plan: FertilizationPlanData }

// referenceFunctions.ts
getAvailableCrops() -> { crops: Array<{ id: string, name: string, isLeafy: boolean }> }
getReferenceData() -> { organicFertilizers: OrganicFertilizerSpec[] }
```

### 7.3 Obsluga bledow

Bledy domenowe sa mapowane na `HttpsError` przez `mapDomainError()`:
- `PlanNotFoundError` -> `NOT_FOUND`
- `PlanNotDraftError` -> `FAILED_PRECONDITION`
- `UnsupportedCropError` -> `INVALID_ARGUMENT`
- `UnsupportedLabMethodError` -> `INVALID_ARGUMENT`
- `InvalidSoilSampleError` -> `INVALID_ARGUMENT`

---

## 8. Firestore - struktura danych

### 8.1 Kolekcja

```
accounts/{accountId}/fertilization_plans/{planId}
```

Jeden dokument = jeden plan nawozenia. Probki, obliczenia, nawozy przechowywane inline (nie w subcollections).

### 8.2 Schemat dokumentu

```json
{
  "id": "abc123",
  "accountId": "acc-001",
  "farmId": "farm-001",
  "fieldId": "field-001",
  "season": "2025/2026",
  "labMethod": "egner",
  "crop": "pszenica_ozima",
  "plannedYield": 7.5,
  "yieldCorrections": { "P": 0, "K": 0, "Mg": 0 },
  "soilCategory": "srednia",
  "samples": [
    { "id": "s1", "P": 12.5, "K": 16.0, "Mg": 5.2, "pH": 5.8, "soilCategory": "srednia" }
  ],
  "mineralFertilizers": [
    { "name": "Polifoska 6", "dose": 300, "N": 6, "P2O5": 20, "K2O": 30, "MgO": 0 }
  ],
  "organicFertilizers": [
    { "type": "obornik_bydlecy", "dose": 30, "N": 5, "P2O5": 3, "K2O": 6, "MgO": 1.5,
      "utilization": { "N": 0.25, "P2O5": 0.30, "K2O": 0.60, "MgO": 0.40 } }
  ],
  "calculations": [
    {
      "sampleId": "s1",
      "P2O5": { "uptake": 81.0, "uptakeCorrected": 81.0, "naturalLosses": 2.0, ... "doseFinal": 0 },
      "K2O": { "uptake": 138.75, ... "doseFinal": 45.2 },
      "MgO": { "uptake": 26.25, ... "doseFinal": 12.8 },
      "limingDose": null
    }
  ],
  "fieldSummary": { "P2O5": 0, "K2O": 45.2, "MgO": 12.8, "CaO": 0 },
  "limingRequirement": null,
  "status": "calculated",
  "createdAt": "2025-12-01T10:00:00Z",
  "updatedAt": "2025-12-01T10:05:00Z"
}
```

### 8.3 Repository port

```typescript
interface FertilizationPlanRepository {
  save(accountId: AccountId, plan: FertilizationPlanData): Promise<void>;
  findById(accountId: AccountId, planId: PlanId): Promise<FertilizationPlanData | null>;
  findByFieldId(accountId: AccountId, fieldId: FieldId): Promise<FertilizationPlanData[]>;
  findByFarmId(accountId: AccountId, farmId: FarmId): Promise<FertilizationPlanData[]>;
  listByAccount(accountId: AccountId, filters?: { season?: string; fieldId?: string; farmId?: string }): Promise<FertilizationPlanData[]>;
  delete(accountId: AccountId, planId: PlanId): Promise<void>;
}
```

Implementacja: `FirestorePlanRepository` w `infrastructure/persistence/`.

---

## 9. Punkty integracji

### 9.1 Zaleznosci od innych contextow

| Context | Typ zaleznosci | Opis |
|---------|---------------|------|
| `farm-management` | **Referencyjna** (loose coupling) | `farmId` i `fieldId` przechowywane jako stringi; brak bezposredniego importu |
| `sampling` | **Domyslna** (przyszla) | Probki glebowe prawdopodobnie beda pochodzily z contextu sampling |
| `shared-kernel` | **Bezposrednia** | Branded IDs (`AccountId`, `PlanId`, `FarmId`, `FieldId`), `DomainError` |

### 9.2 Vendoring do api-gateway

```
packages/api-gateway/_vendor/ctx-precision-ag/
```

Modul jest vendorowany do api-gateway, ktory rejestruje Cloud Functions. Pozwala to na deployment bez circular dependencies miedzy packages.

### 9.3 Wykorzystanie client-side

Frontend (web) importuje `calculateFullPlan()` bezposrednio z pakietu `@meteotrack/ctx-precision-ag` do **client-side preview** obliczen. Uzytkownik widzi wynik natychmiast bez roundtripa do serwera.

### 9.4 Strony frontendowe

| Sciezka | Plik | Opis |
|---------|------|------|
| `/plans/poznan` | `packages/web/src/app/(dashboard)/plans/poznan/page.tsx` | Lista planow nawozenia |
| `/plans/poznan/new` | `packages/web/src/app/(dashboard)/plans/poznan/new/page.tsx` | Tworzenie nowego planu (wizard 4-krokowy) |
| `/plans/poznan/[planId]` | `packages/web/src/app/(dashboard)/plans/poznan/[planId]/page.tsx` | Widok szczegolowy planu |

### 9.5 Komponenty frontendowe

| Komponent | Plik | Opis |
|-----------|------|------|
| `DoseSummaryCard` | `packages/web/src/components/fertilization/DoseSummaryCard.tsx` | Karta podsumowania dawek P2O5, K2O, MgO, CaO |
| `LimingCard` | `packages/web/src/components/fertilization/LimingCard.tsx` | Karta potrzeb wapnowania |
| `SampleResultsTable` | `packages/web/src/components/fertilization/SampleResultsTable.tsx` | Tabela wynikow per probka |
| `NutrientBreakdownTable` | `packages/web/src/components/fertilization/NutrientBreakdownTable.tsx` | Rozbicie 12-krokowe per skladnik |
| `PlanDetailClient` | `packages/web/src/app/(dashboard)/plans/poznan/[planId]/plan-detail-client.tsx` | Client component widoku szczegolowego |

### 9.6 Narzedzia frontendowe

| Plik | Opis |
|------|------|
| `packages/web/src/lib/use-local-poznan-plans.ts` | Hook do persystencji planow w localStorage (offline) |
| `packages/web/src/lib/firebase-callable.ts` | Wrappery Firebase callable functions (client SDK) |
| `packages/web/src/lib/mock-data/plans.ts` | Mock data dla planow |

Frontend uzywa **dual-mode**:
1. **Client-side calculation** — natychmiastowy wynik z `calculateFullPlan()` + zapis do localStorage
2. **Cloud Functions** — opcjonalny zapis do Firestore (aktywny gdy `NEXT_PUBLIC_USE_EMULATORS=true`)

---

## 10. Znane braki i TODO

### 10.1 Brakujace handlery

- [ ] **DeletePlanHandler** - usuwanie planow (port `delete` istnieje w repository, brak handlera i Cloud Function)
- [ ] **ArchivePlanHandler** - archiwizacja planow (status `archived` istnieje, brak workflow)

### 10.2 Event publishing

- [ ] Eventy (`PlanCreated`, `PlanCalculated`, `PlanApproved`) sa zdefiniowane ale **NIE sa publikowane**
- [ ] Brak `EventPublisherPort` w precision-ag (istnieje w farm-management)
- [ ] Brak event sourcing - stan planu jest mutowany bezposrednio

### 10.3 Brakujace funkcjonalnosci (roadmap)

| Funkcjonalnosc | Priorytet | Opis |
|----------------|-----------|------|
| **Eksport VRA/VRS** | P1 | Generowanie map zmiennego nawozenia (App #17) |
| **Integracja maszynowa** | P2 | ISO 11783 (ISOBUS), eksport do terminali John Deere/CLAAS/etc. |
| **Korekty pogodowe** | P2 | Dostosowanie dawek na podstawie warunkow pogodowych |
| **Korekta wieloletnia** | P2 | Uwzglednienie historii nawozenia z poprzednich lat |
| **Audit trail** | P1 | Historia zmian planu (kto, kiedy, co zmienil) |
| **Batch calculations** | P1 | Obliczanie wielu planow jednoczesnie |
| **Edytor nawozenia** | P1 | Interaktywna edycja dawek per strefa (App #21) |
| **Plans PRO** | P1 | Zaawansowane scenariusze, porownanie wariantow (App #22) |
| **Nawozenie azotowe (N)** | P2 | Osobny algorytm (N nie jest czescia metody PKMg Szkoly Poznanskiej) |

### 10.4 Techniczne TODO

- [ ] Testy integracyjne Cloud Functions (obecnie tylko unit test silnika obliczeniowego)
- [ ] Firestore security rules dla `fertilization_plans`
- [ ] Firestore composite indexes (farmId + season, fieldId + season)
- [ ] Walidacja wejscia na granicy systemu (Cloud Functions) - obecnie minimalna
- [ ] Rate limiting / quota per account
- [ ] Optymalizacja: cache danych referencyjnych w Cloud Functions (cold start)

---

## 11. Status implementacji

### 11.1 Podsumowanie

| Warstwa | Status | Pokrycie |
|---------|--------|----------|
| Domain - typy i dane referencyjne | DONE | 100% (20 upraw, 7 nawozow, tabele graniczne Egner + Mehlich, wspolczynniki konwersji) |
| Domain - silnik obliczeniowy | DONE | 100% (12 krokow + wapnowanie + field summary) |
| Domain - eventy | DEFINED | 0% (3 eventy zdefiniowane, nie publikowane) |
| Domain - bledy | DONE | 100% (5 klas bledow domenowych) |
| Application - command handlers | DONE | 100% (5 handlerów: Create, AddSamples, Calculate, UpdateAssumptions, Approve) |
| Application - query handlers | DONE | 100% (3 handlery: GetPlan, ListPlans, GetAvailableCrops) |
| Infrastructure - Firestore repo | DONE | 100% (CRUD + filtry po farmId, fieldId, season) |
| Infrastructure - Cloud Functions | DONE | 100% (9 funkcji onCall z RBAC) |
| Testy unit | DONE | 14 testow silnika obliczeniowego (vitest) — 100% pass |
| Testy integracyjne | NOT STARTED | 0% (brak testow Cloud Functions / Firestore) |
| Frontend - wizard (new plan) | DONE | 4-step wizard: zalozenia, probki, nawozy, wyniki |
| Frontend - detail view | DONE | Widok szczegolowy planu z expandable breakdowns |
| Frontend - lista planow | DONE | Strona `/plans/poznan` z lista planow |
| Frontend - komponenty | DONE | 4 reusable components: DoseSummaryCard, LimingCard, SampleResultsTable, NutrientBreakdownTable |
| Frontend - localStorage | DONE | Offline persistence planow (use-local-poznan-plans hook) |
| Frontend - Firebase integration | DONE | Callable wrappers dla 9 Cloud Functions |
| VRA/VRS eksport | NOT STARTED | 0% |
| Event publishing | NOT STARTED | 0% |

### 11.2 Testy (szczegoly)

Plik: `packages/contexts/precision-ag/src/__tests__/poznan-engine.test.ts`

| Test | Status |
|------|--------|
| Obliczenia pszenica ozima 8 t/ha Egner srednia | PASS |
| Korekta glebowa (delta != 0) | PASS |
| Cap korekty glebowej +-50% | PASS |
| Srednia wielu probek (field summary) | PASS |
| Korekta plonowa % | PASS |
| Doplyw z nawozow mineralnych | PASS |
| Obliczenia Mehlich M3 | PASS |
| Blad dla nieznanej uprawy | PASS |
| Dawka wapnowania (gleba kwasna) | PASS |
| Brak wapnowania (pH neutralne) | PASS |
| 20 upraw dostepnych | PASS |
| Znalezienie pszenicy ozimej | PASS |
| Klasyfikacja wapnowania | PASS |
| Klasyfikacja zasobnosci (content class) | PASS |

### 11.3 Eksporty publiczne pakietu

Plik `index.ts` eksportuje:

- **Reference Data**: `CROP_NUTRIENT_UPTAKE`, `getCropById`, `getAvailableCrops`, `NATURAL_LOSSES`, `NATURAL_INFLOW`, `BOUNDARY_*_EGNER`, `BOUNDARY_*_MEHLICH`, `getContentClass`, `getBoundaryNumber`, `ORGANIC_FERTILIZERS`, `getOrganicFertilizerById`, `CONVERSION_FACTORS`, `classifyLiming`
- **Domain Services**: `calculateFullPlan` (glowny silnik) + typy: `CalculationParams`, `SoilSampleInput`, `MineralFertilizerInput`, `OrganicFertilizerInput`, `SampleCalculationResult`, `FieldSummary`, `FullCalculationResult`
- **Errors**: 5 klas bledow domenowych (`InvalidSoilSampleError`, `UnsupportedCropError`, `UnsupportedLabMethodError`, `PlanNotFoundError`, `PlanNotDraftError`)
- **Events**: 3 typy eventow (`PlanCreatedEvent`, `PlanCalculatedEvent`, `PlanApprovedEvent`) + union `PrecisionAgEvent`
- **Ports**: `FertilizationPlanRepository`, `FertilizationPlanData`, `NutrientCalcData`, command/query interfaces
- **Application**: 5 command handlers + 3 query handlers
- **Infrastructure**: `FirestorePlanRepository`, 9 Cloud Functions

### 11.4 Ostatnia weryfikacja

> Data: 2026-02-25
> Testy: 14/14 PASS
> Build: OK
> Status: Modul w pelni funkcjonalny (backend + frontend)
