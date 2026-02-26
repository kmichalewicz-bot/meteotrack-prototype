# #13 Soil Intelligence - Specyfikacja szczegolowa

> **Status**: DRAFT - DDD v1 (warstwa domenowa kompletna)
> **Priorytet**: P0 - CORE DOMAIN calej platformy Meteotrack
> **Zrodlo prawdy**: Ten plik + `master-spec.md` + `ddd-architecture.md` + kod zrodlowy w `packages/contexts/soil-intelligence/`
> **Bounded Context**: `soil-intelligence` (`packages/contexts/soil-intelligence/`)
> **Package**: `@meteotrack/ctx-soil-intelligence`
> **Platforma**: Web + Mobile (iOS/Android)
> **Powiazane aplikacje**: #13 (Soil Intelligence), #4 (Soil Nutrient Maps), #7 (NDVI), #8 (NDMI), #9 (Water Stagnation), #16 (Advanced Water Stress), #19 (Management Zones), #20 (Scenario Simulator)

---

## 1. Zakres modulu

Soil Intelligence to **CORE DOMAIN calej platformy Meteotrack** - serce inteligencji glebowej. Wszystkie pozostale moduly (nawozenie, precision-ag, sampling, marketplace) konsumuja dane i zdarzenia produkowane przez ten kontekst. Odpowiada za:

- Przyjmowanie i przetwarzanie wynikow analiz glebowych z laboratoriow
- Klasyfikacje CEC (pojemnosci sorpcyjnej) i budowe stref zarzadzania na jej podstawie
- Obliczanie nasycenia kationami (Ca, Mg, K, Na) wg ramowek BCSR i sufficiency_level
- Generowanie Soil Health Score - zlozonego wyniku zdrowia gleby z 6 wagowanymi pod-wynikami
- Wykrywanie ostrzezen o degradacji gleby (7 typow) z algorytmem waznosci
- Tworzenie planow naprawczych (RecoveryPlan) - wielosezonowych harmonogramow korekcji
- Generowanie scenariuszy optymalizacji (4 strategie) z analiza ROI
- Tworzenie narracji AI (Claude) - czytelnych opisow stanu gleby po polsku
- Obliczanie wplywu finansowego odchylen i korekcji (PLN/ha)
- Emitowanie zdarzen domenowych do innych bounded contextow (precision-ag, marketplace, notifications)

### Dlaczego CORE DOMAIN?

| Aspekt | Uzasadnienie |
|--------|-------------|
| **Unikalna wartosc** | Zadna konkurencyjna platforma w Polsce nie oferuje tak zaawansowanej analizy CEC + kationow z narracja AI |
| **Przewaga konkurencyjna** | Algorytmy scoringu, klasyfikacji i ostrzezen sa wlasnoscia intelektualna Meteotrack |
| **Zlozonosc** | 7 encji, 5 value objects, 13 zdarzen domenowych, wielowymiarowe algorytmy |
| **Centralnosc** | 8 aplikacji z master-spec bezposrednio zalezy od tego kontekstu |

---

## 2. Stan obecny (co juz istnieje)

### Warstwa domenowa (18 plikow .ts)

```
packages/contexts/soil-intelligence/src/
  domain/
    entities/
      SoilAnalysis.ts          <- AGGREGATE ROOT
      SamplePoint.ts           <- Entity
      CecZone.ts               <- Entity
      DegradationWarning.ts    <- Entity
      NarrativeInsight.ts      <- Entity
      OptimizationScenario.ts  <- Entity
      RecoveryPlan.ts          <- Entity
      index.ts
    events/
      index.ts                 <- 13 typow zdarzen + payload interfaces
    value-objects/
      CationSaturation.ts      <- Value Object
      CecClassification.ts     <- Value Object
      DeviationFromIdeal.ts    <- Value Object
      SoilHealthScore.ts       <- Value Object
      FinancialImpact.ts       <- Value Object
      index.ts
  __tests__/
    value-objects.test.ts      <- Testy jednostkowe value objects
    fixtures.ts                <- Dane testowe
  index.ts
```

### Warstwa aplikacji

**PUSTA** - brak command handlers, query handlers, serwisow aplikacyjnych.

### Warstwa infrastruktury

**PUSTA** - brak repozytoriow Firestore, brak HTTP Cloud Functions, brak adapterow.

---

## 3. Model domenowy

### 3.1 SoilAnalysis (AGGREGATE ROOT)

Centralny agregat kontekstu. Reprezentuje jedna kompletna analize glebowa pola powiazana ze zleceniem laboratoryjnym.

#### Wlasciwosci

| Wlasciwosc | Typ | Opis |
|------------|-----|------|
| `id` | `SoilAnalysisId` | Branded ID agregatu |
| `fieldId` | `FieldId` | Referencja do pola (z `farm-management`) |
| `farmId` | `FarmId` | Referencja do gospodarstwa |
| `accountId` | `AccountId` | Referencja do konta uzytkownika |
| `labOrderId` | `LabOrderId` | Referencja do zlecenia laboratoryjnego |
| `labName` | `string` | Nazwa laboratorium |
| `sampledAt` | `Timestamp` | Data pobrania probki |
| `receivedAt` | `Timestamp` | Data otrzymania wynikow |
| `status` | `AnalysisStatus` | `pending_lab` / `processing` / `ready` / `outdated` |
| `framework` | `AnalysisFramework` | `bcsr` / `sufficiency_level` |
| `phKcl` | `number` | pH w KCl |
| `phKclClass` | `NutrientClass` | Klasa pH: `very_low`..`very_high` |
| `phosphorusMg` | `number` | Fosfor (mg/kg) |
| `phosphorusClass` | `NutrientClass` | Klasa fosforu |
| `potassiumMg` | `number` | Potas (mg/kg) |
| `potassiumClass` | `NutrientClass` | Klasa potasu |
| `magnesiumMg` | `number` | Magnez (mg/kg) |
| `magnesiumClass` | `NutrientClass` | Klasa magnezu |
| `organicMatterPct` | `number` | Materia organiczna (%) |
| `organicMatterClass` | `NutrientClass` | Klasa materii organicznej |
| `cecMePer100g` | `number` | CEC (me/100g) |
| `cecClassification` | `CecClassification` | Klasyfikacja CEC (value object) |
| `cationSaturation` | `CationSaturation` | Nasycenie kationami (value object) |
| `deviationsFromIdeal` | `DeviationFromIdeal[]` | Odchylenia od idealnych proporcji kationow |
| `soilHealthScore` | `SoilHealthScore \| null` | Wynik zdrowia gleby (null przed obliczeniem) |
| `degradationWarnings` | `DegradationWarning[]` | Ostrzezenia o degradacji |
| `narrativeInsight` | `NarrativeInsight \| null` | Narracja AI |
| `financialImpactTotal` | `FinancialImpact \| null` | Calkowity wplyw finansowy |
| `createdAt` | `Timestamp` | Data utworzenia |
| `updatedAt` | `Timestamp` | Data ostatniej modyfikacji |
| `version` | `number` | Wersja agregatu (optimistic locking) |

#### Komendy

| Komenda | Opis | Emitowane zdarzenie |
|---------|------|---------------------|
| `create()` | Factory method - tworzy nowa analize ze statusem `pending_lab`, automatycznie oblicza odchylenia kationow | `ANALYSIS_CREATED` |
| `startProcessing()` | Przejscie do statusu `processing` | `analysis.processing` |
| `completeAnalysis(score, warnings, narrative, financialImpact)` | Finalizacja analizy ze statusem `ready` | `ANALYSIS_READY` |
| `markOutdated()` | Oznaczenie analizy jako nieaktualnej | `ANALYSIS_OUTDATED` |
| `switchFramework(framework)` | Przelaczenie ramowki analizy (BCSR / sufficiency_level), automatyczny przelicznik odchylen | _(brak zdarzenia)_ |
| `reconstitute(id, props)` | Factory do odtworzenia z persystencji | _(brak zdarzenia)_ |

#### Cykl zycia

```
pending_lab  ──startProcessing()──>  processing  ──completeAnalysis()──>  ready
                                                                            │
                                                                    markOutdated()
                                                                            │
                                                                            v
                                                                        outdated
```

---

### 3.2 SamplePoint (Entity)

Pojedynczy punkt pobrania probki glebowej na polu. Przechowuje surowe dane laboratoryjne dla konkretnej lokalizacji GPS.

#### Wlasciwosci

| Wlasciwosc | Typ | Opis |
|------------|-----|------|
| `id` | `SamplePointId` | Branded ID |
| `fieldId` | `FieldId` | Powiazanie z polem |
| `location` | `GeoPoint` | Wspolrzedne GPS punktu pobrania |
| `sampleNumber` | `number` | Numer probki w ramach analizy |
| `collectedAt` | `Timestamp` | Data pobrania probki |
| `labOrderId` | `LabOrderId \| null` | Powiazanie ze zleceniem lab (moze byc null przed wyslaniem) |
| `cecMePer100g` | `number` | CEC w punkcie |
| `cationSaturation` | `CationSaturation` | Nasycenie kationami w punkcie |
| `phKcl` | `number` | pH w KCl |
| `phosphorusMg` | `number` | Fosfor (mg/kg) |
| `potassiumMg` | `number` | Potas (mg/kg) |
| `magnesiumMg` | `number` | Magnez (mg/kg) |
| `organicMatterPct` | `number` | Materia organiczna (%) |

#### Komendy

| Komenda | Opis |
|---------|------|
| `linkLabOrder(labOrderId)` | Powiazanie punktu ze zleceniem laboratoryjnym |

---

### 3.3 CecZone (Entity)

Strefa zarzadzania oparta o klasyfikacje CEC. Grupa punktow pomiarowych o podobnej pojemnosci sorpcyjnej, wyznaczajaca granice przestrzenna ze strategia dawkowania.

#### Wlasciwosci

| Wlasciwosc | Typ | Opis |
|------------|-----|------|
| `id` | `CecZoneId` | Branded ID |
| `fieldId` | `FieldId` | Powiazanie z polem |
| `managementZoneId` | `ManagementZoneId` | Referencja do strefy zarzadzania (z `farm-management`) |
| `zoneName` | `string` | Nazwa strefy |
| `boundary` | `GeoPolygon` | Granica przestrzenna strefy |
| `areaHectares` | `number` | Powierzchnia (ha) |
| `avgCec` | `number` | Srednie CEC w strefie |
| `cecClassification` | `CecClassification` | Klasyfikacja CEC strefy |
| `avgCationSaturation` | `CationSaturation` | Srednie nasycenie kationami |
| `samplePointIds` | `SamplePointId[]` | Punkty pomiarowe nalezace do strefy |
| `dosageStrategy` | `DosageStrategy` | Strategia dawkowania: `frequent_small` / `standard` / `large_single` |

#### Strategie dawkowania wg CEC

| Klasa CEC | Strategia | Uzasadnienie |
|-----------|-----------|-------------|
| `very_low` / `low` | `frequent_small` | Niska pojemnosc sorpcyjna - duze dawki = wymywanie |
| `medium` | `standard` | Standardowe dawkowanie |
| `high` / `very_high` | `large_single` | Gleba efektywnie magazynuje skladniki |

#### Komendy

| Komenda | Opis |
|---------|------|
| `updateBoundary(boundary, areaHectares)` | Aktualizacja granicy przestrzennej strefy |
| `addSamplePoint(samplePointId)` | Dodanie punktu pomiarowego do strefy (idempotentne) |

---

### 3.4 DegradationWarning (Entity)

Ostrzezenie o degradacji gleby wykryte automatycznie na podstawie analizy. System rozpoznaje 7 typow degradacji i automatycznie klasyfikuje waznosc.

#### Typy degradacji

| Typ | Opis | Przykladowy tytul (PL) |
|-----|------|------------------------|
| `ca_dominance` | Dominacja wapnia - blokowanie Mg i K | "Nadmiar wapnia" |
| `mg_deficiency` | Niedobor magnezu - najwyzsza strata finansowa | "Niedobor magnezu" |
| `k_deficiency` | Niedobor potasu | "Niedobor potasu" |
| `na_toxicity` | Toksycznosc sodu - zasolenie gleby | "Toksycznosc sodu" |
| `cec_decline` | Spadek pojemnosci sorpcyjnej | "Spadek CEC" |
| `om_decline` | Spadek materii organicznej | "Spadek materii organicznej" |
| `ph_drift` | Dryf pH (zakwaszenie lub alkalizacja) | "Dryf pH" |

#### Algorytm klasyfikacji waznosci

```typescript
relativeDeviation = |currentValue - thresholdValue| / |thresholdValue|

if (relativeDeviation > 0.5) → 'critical'
if (relativeDeviation > 0.2) → 'warning'
else                         → 'info'
```

#### Wlasciwosci

| Wlasciwosc | Typ | Opis |
|------------|-----|------|
| `id` | `DegradationWarningId` | Branded ID |
| `fieldId` | `FieldId` | Powiazanie z polem |
| `type` | `DegradationType` | Jeden z 7 typow degradacji |
| `severity` | `WarningSeverity` | `info` / `warning` / `critical` |
| `titlePl` | `string` | Tytul po polsku |
| `descriptionPl` | `string` | Opis po polsku |
| `currentValue` | `number` | Aktualna wartosc parametru |
| `thresholdValue` | `number` | Wartosc progowa |
| `estimatedCostPlnPerHa` | `number` | Szacowany koszt degradacji (PLN/ha) |
| `detectedAt` | `Timestamp` | Data wykrycia |
| `acknowledgedAt` | `Timestamp \| null` | Data potwierdzenia przez uzytkownika |

#### Komendy

| Komenda | Opis |
|---------|------|
| `detect(params)` | Factory method - tworzy ostrzezenie z automatyczna klasyfikacja waznosci |
| `acknowledge(at)` | Potwierdzenie ostrzezenia przez uzytkownika |

---

### 3.5 NarrativeInsight (Entity)

Narracja generowana przez AI (Claude API). Czytelny opis stanu gleby po polsku, zrozumialy dla rolnika. Trzy poziomy (tiers) szczegolowosci.

#### Tiers narracji

| Tier | Opis | Przyklad |
|------|------|---------|
| `headline` | Krotki naglowek (1 zdanie) | "Gleba w dobrej kondycji, ale brakuje magnezu" |
| `full` | Pelna narracja (2-4 akapity) | Szczegolowy opis stanu gleby, przyczyn i zalecen |
| `crop_specific` | Narracja specyficzna dla uprawy | "Dla pszenicy ozimej niedobor Mg moze obnizyc plon o 12%" |

#### Wlasciwosci

| Wlasciwosc | Typ | Opis |
|------------|-----|------|
| `id` | `NarrativeInsightId` | Branded ID |
| `fieldId` | `FieldId` | Powiazanie z polem |
| `tier` | `NarrativeTier` | `headline` / `full` / `crop_specific` |
| `headline` | `string` | Naglowek (zawsze obecny) |
| `fullNarrative` | `string \| null` | Pelna narracja (null dla tier=headline) |
| `cropSpecificNarrative` | `string \| null` | Narracja per uprawa |
| `cropName` | `string \| null` | Nazwa uprawy (dla tier=crop_specific) |
| `generatedAt` | `Timestamp` | Data wygenerowania |
| `modelVersion` | `string` | Wersja modelu AI (np. `claude-3-sonnet-20240229`) |
| `inputHash` | `string` | Hash danych wejsciowych (deduplikacja - nie generuj ponownie dla tych samych danych) |

---

### 3.6 OptimizationScenario (Entity)

Scenariusz optymalizacji nawozenia z analiza ROI. Kazdy scenariusz reprezentuje inna strategie zarzadzania polem.

#### 4 Strategie

| Strategia | Etykieta PL | Opis | Typowy profil ryzyka |
|-----------|-------------|------|---------------------|
| `yield_max` | "Maksymalizacja plonu" | Pelne nawozenie na maks. plon | `medium`-`high` |
| `cost_efficiency` | "Optymalizacja kosztow" | Minimalny koszt przy akceptowalnym plonie | `low` |
| `drought_resilience` | "Odpornosc na susze" | Nastawienie na retencje wody i odpornosc | `low`-`medium` |
| `regenerative` | "Regeneracja gleby" | Dlugookresowa poprawa zdrowia gleby | `low` |

#### Wlasciwosci

| Wlasciwosc | Typ | Opis |
|------------|-----|------|
| `id` | `OptimizationScenarioId` | Branded ID |
| `fieldId` | `FieldId` | Powiazanie z polem |
| `strategy` | `ScenarioStrategy` | Jedna z 4 strategii |
| `strategyLabelPl` | `string` | Etykieta strategii po polsku |
| `cropName` | `string` | Uprawa (np. "Pszenica ozima") |
| `season` | `string` | Sezon (np. "2025/2026") |
| `products` | `ScenarioProduct[]` | Lista produktow z harmonogramem |
| `totalCostPlnPerHa` | `number` | Calkowity koszt (PLN/ha) |
| `estimatedYieldDtPerHa` | `number` | Szacowany plon (dt/ha) |
| `estimatedYieldChangeDtPerHa` | `number` | Zmiana plonu vs baseline (dt/ha) |
| `roiPct` | `number` | Zwrot z inwestycji (%) |
| `riskLevel` | `RiskLevel` | `low` / `medium` / `high` |
| `applicationTimeline` | `string` | Opis harmonogramu aplikacji |
| `createdAt` | `Timestamp` | Data utworzenia |

#### ScenarioProduct (pod-obiekt)

| Wlasciwosc | Typ | Opis |
|------------|-----|------|
| `productName` | `string` | Nazwa produktu |
| `productId` | `string \| null` | ID produktu z marketplace (opcjonalne) |
| `doseKgPerHa` | `number` | Dawka (kg/ha) |
| `costPlnPerHa` | `number` | Koszt (PLN/ha) |
| `applicationMonth` | `number` | Miesiac aplikacji (1-12) |
| `applicationLabel` | `string` | Etykieta terminu (np. "Marzec - przedsiewnie") |

---

### 3.7 RecoveryPlan (Entity)

Wielosezonowy plan naprawczy dla wykrytej degradacji. Zawiera harmonogram krokow z produktami, oczekiwanymi wynikami i analiza finansowa.

#### Wlasciwosci

| Wlasciwosc | Typ | Opis |
|------------|-----|------|
| `id` | `RecoveryPlanId` | Branded ID |
| `fieldId` | `FieldId` | Powiazanie z polem |
| `degradationType` | `DegradationType` | Typ degradacji, ktora plan naprawia |
| `diagnosisPl` | `string` | Diagnoza po polsku |
| `targetDescription` | `string` | Opis celu naprawczego |
| `steps` | `RecoveryPlanStep[]` | Kroki planu |
| `totalCostPlnPerHa` | `number` | Calkowity koszt (PLN/ha) |
| `totalDurationSeasons` | `number` | Dlugosc planu w sezonach |
| `financialImpact` | `FinancialImpact` | Analiza finansowa (value object) |
| `createdAt` | `Timestamp` | Data utworzenia |

#### RecoveryPlanStep (pod-obiekt)

| Wlasciwosc | Typ | Opis |
|------------|-----|------|
| `seasonOffset` | `number` | Numer sezonu (0 = biezacy) |
| `seasonLabel` | `string` | Etykieta sezonu (np. "Sezon 2025/2026") |
| `products` | `RecoveryPlanProduct[]` | Produkty do zastosowania |
| `expectedOutcome` | `string` | Oczekiwany rezultat po tym kroku |
| `retestRecommended` | `boolean` | Czy zalecane ponowne badanie po tym kroku |

#### RecoveryPlanProduct (pod-obiekt)

| Wlasciwosc | Typ | Opis |
|------------|-----|------|
| `productName` | `string` | Nazwa produktu |
| `doseKgPerHa` | `number` | Dawka (kg/ha) |
| `applicationTiming` | `string` | Termin aplikacji |
| `costPlnPerHa` | `number` | Koszt (PLN/ha) |

---

## 4. Value Objects

### 4.1 CationSaturation

Nasycenie kationami baz w kompleksie sorpcyjnym gleby. Centralny value object dla analizy CEC.

#### Wlasciwosci

| Wlasciwosc | Typ | Walidacja |
|------------|-----|-----------|
| `calciumPct` | `number` | 0-100% |
| `magnesiumPct` | `number` | 0-100% |
| `potassiumPct` | `number` | 0-100% |
| `sodiumPct` | `number` | 0-100% |

**Invariant**: `Ca% + Mg% + K% + Na% <= 100%` (z tolerancja IEEE 754 EPSILON = 0.01)

#### Wlasciwosci obliczane

| Wlasciwosc | Wzor |
|------------|------|
| `totalBaseSaturationPct` | `Ca% + Mg% + K% + Na%` |
| `hydrogenPct` | `max(0, 100 - totalBaseSaturationPct)` |

#### Metody

| Metoda | Opis |
|--------|------|
| `deviationsFromIdeal(framework)` | Oblicza 4 odchylenia (Ca, Mg, K, Na) wg wybranej ramowki |

#### Ramowki analizy (AnalysisFramework)

| Ramowka | Ca% | Mg% | K% | Na% | Zastosowanie |
|---------|-----|-----|-----|------|-------------|
| **BCSR** (Basic Cation Saturation Ratio) | 60-70 | 10-20 | 2-5 | 0.5-3 | Dominujaca metoda w Europie, precyzyjna |
| **sufficiency_level** | 40-80 | 5-25 | 1-7 | 0-5 | Szersza tolerancja, popularna w USA |

---

### 4.2 CecClassification

Klasyfikacja pojemnosci sorpcyjnej gleby (CEC) z polskimi etykietami, kolorami UI i implikacjami dla zarzadzania.

#### Progi klasyfikacji

| CEC (me/100g) | Klasa | Etykieta PL | Kolor HEX | Strategia dawkowania |
|----------------|-------|-------------|-----------|---------------------|
| < 5 | `very_low` | Bardzo niska | `#DC2626` (czerwony) | `frequent_small` |
| 5 - 10 | `low` | Niska | `#EA580C` (pomaranczowy) | `frequent_small` |
| 10 - 15 | `medium` | Srednia | `#D97706` (zolty) | `standard` |
| 15 - 25 | `high` | Wysoka | `#3D7A3D` (zielony) | `large_single` |
| > 25 | `very_high` | Bardzo wysoka | `#1D4ED8` (niebieski) | `large_single` |

#### Implikacje dla zarzadzania (PL)

| Klasa | Implikacja |
|-------|-----------|
| `very_low` | Gleba o bardzo niskiej pojemnosci sorpcyjnej. Wymagane czeste, male dawki nawozow. Unikac jednorazowych duzych aplikacji - ryzyko wymywania. |
| `low` | Niska zdolnosc zatrzymywania skladnikow. Zalecane dzielenie dawek nawozowych na 2-3 aplikacje w sezonie. |
| `medium` | Przecietna pojemnosc sorpcyjna. Standardowe dawkowanie nawozow, monitorowac bilans kationow. |
| `high` | Dobra pojemnosc sorpcyjna. Gleba efektywnie magazynuje skladniki. Mozliwe jednorazowe aplikacje wiekszych dawek. |
| `very_high` | Bardzo wysoka pojemnosc sorpcyjna. Gleba doskonale buforuje skladniki. Uwaga na potencjalne blokowanie mikroelementow przy wysokim pH. |

---

### 4.3 DeviationFromIdeal

Odchylenie pojedynczego kationu od idealnych proporcji, z automatyczna klasyfikacja waznosci i szacunkiem wplywu finansowego.

#### Parametry kationow

| Parametr | Symbol | Wplyw finansowy (PLN/ha) |
|----------|--------|-------------------------|
| Wapn (Calcium) | `Ca` | 100 - 300 |
| Magnez (Magnesium) | `Mg` | **380 - 900** (najwyzszy!) |
| Potas (Potassium) | `K` | 200 - 500 |
| Sod (Sodium) | `Na` | 50 - 150 |

> **Uwaga**: Magnez ma najwyzszy wplyw finansowy sposrod wszystkich kationow. Niedobor Mg jest najczestszym i najkosztowniejszym problemem na polskich glebach.

#### Algorytm waznosci

```typescript
// 1. Oblicz odchylenie procentowe
if (actualPct < idealMin)     → deviationPct = actualPct - idealMin  (ujemne = niedobor)
if (actualPct > idealMax)     → deviationPct = actualPct - idealMax  (dodatnie = nadmiar)
if (idealMin <= actualPct <= idealMax) → deviationPct = 0           (optymalnie)

// 2. Oblicz wzgledne odchylenie od srodka zakresu
idealMid = (idealMin + idealMax) / 2
absDeviationFromMid = |actualPct - idealMid|
halfRange = (idealMax - idealMin) / 2
relativeDeviation = (absDeviationFromMid - halfRange) / halfRange

// 3. Klasyfikacja waznosci
if (deviationPct === 0)                                              → 'optimal'
if (|relativeDeviation| < 0.2 || |deviationPct| < 2)                → 'minor'
if (|relativeDeviation| < 0.5 || |deviationPct| < 5)                → 'moderate'
else                                                                  → 'severe'
```

#### Obliczanie wplywu finansowego

```typescript
// Dla waznosci != 'optimal':
const severityMultiplier = { optimal: 0, minor: 0.3, moderate: 0.6, severe: 1.0 }
financialImpactPlnPerHa = round(range.min + (range.max - range.min) * multiplier)
```

---

### 4.4 SoilHealthScore

Zlozony wynik zdrowia gleby, obliczany jako srednia wazona 6 pod-wynikow. Kazdy pod-wynik ma zakres 0-100.

#### Wagi pod-wynikow

| Pod-wynik | Waga | Opis |
|-----------|------|------|
| `cecBalance` | **25%** | Rownowaga kompleksu sorpcyjnego |
| `phOptimality` | **20%** | Optymalnosc odczynu gleby |
| `macronutrient` | **20%** | Dostepnosc makroskladnikow (P, K, Mg) |
| `organicMatter` | **15%** | Zawartosc materii organicznej |
| `spatialUniformity` | **10%** | Jednorodnosc przestrzenna (roznice miedzy probkami) |
| `trend` | **10%** | Trend wieloletni (poprawa/pogorszenie) |

#### Wzor obliczania

```
numericScore = round(
  cecBalanceScore * 0.25 +
  phOptimalityScore * 0.20 +
  macronutrientScore * 0.20 +
  organicMatterScore * 0.15 +
  spatialUniformityScore * 0.10 +
  trendScore * 0.10
)
```

#### Skala ocen

| Ocena | Zakres | Etykieta PL |
|-------|--------|-------------|
| **A** | 85 - 100 | Doskonala |
| **B** | 70 - 84 | Dobra |
| **C** | 50 - 69 | Przecietna |
| **D** | 30 - 49 | Slaba |
| **E** | 0 - 29 | Krytyczna |

#### Dodatkowe wlasciwosci

| Wlasciwosc | Typ | Opis |
|------------|-----|------|
| `regionalPercentile` | `number \| null` | Percentyl na tle regionu (opcjonalny) |
| `polishLabel` | `string` | Etykieta oceny po polsku (computed) |

---

### 4.5 FinancialImpact

Analiza finansowa korekcji glebowej. Oblicza ROI, okres zwrotu i korzysc netto.

#### Wzor obliczania

```typescript
FinancialImpact.compute({
  correctionCost,      // Koszt korekcji (PLN/ha)
  yieldGain,           // Przyrost plonu (dt/ha)
  cropPricePlnPerDt,   // Cena uprawy (PLN/dt)
})

// Obliczenia:
estimatedRevenueGain = yieldGain * cropPricePlnPerDt
netBenefit = estimatedRevenueGain - correctionCost
roiPct = round((netBenefit / correctionCost) * 100, 2)   // gdy correctionCost > 0
paybackSeasons = ceil(correctionCost / estimatedRevenueGain)  // gdy revenueGain > 0
```

#### Wlasciwosci wynikowe

| Wlasciwosc | Typ | Opis |
|------------|-----|------|
| `correctionCostPlnPerHa` | `number` | Koszt korekcji (PLN/ha) |
| `estimatedYieldGainDtPerHa` | `number` | Przyrost plonu (dt/ha) |
| `estimatedRevenueGainPlnPerHa` | `number` | Przyrost przychodu (PLN/ha) |
| `netBenefitPlnPerHa` | `number` | Korzysc netto (PLN/ha) |
| `roiPct` | `number` | ROI (%) |
| `paybackSeasons` | `number` | Okres zwrotu (sezony) |

---

## 5. Zdarzenia domenowe (Domain Events)

Kontekst `soil-intelligence` emituje 13 typow zdarzen domenowych. Zdarzenia 1-11 sa wewnetrzne, zdarzenia 12-13 to zdarzenia integracyjne (integration events) emitowane do innych bounded contextow.

### 5.1 Zdarzenia wewnetrzne

| # | Nazwa zdarzenia | Payload | Konsumenci |
|---|----------------|---------|------------|
| 1 | `soil-intelligence.analysis.created` | `analysisId, fieldId, farmId` | Wewnetrzny pipeline przetwarzania |
| 2 | `soil-intelligence.analysis.ready` | `analysisId, fieldId, farmId, numericScore, grade, warningCount` | notifications, dashboard, advisory |
| 3 | `soil-intelligence.analysis.outdated` | `analysisId, fieldId, reason` | Dashboard - aktualizacja statusu |
| 4 | `soil-intelligence.score.computed` | `analysisId, fieldId, numericScore, grade` | Dashboard, raporty |
| 5 | `soil-intelligence.score.changed` | `analysisId, fieldId, previousScore, newScore, previousGrade, newGrade` | notifications (alert o zmianie) |
| 6 | `soil-intelligence.warning.detected` | `warningId, analysisId, fieldId, degradationType, severity, estimatedCostPlnPerHa` | notifications (alert!), advisory |
| 7 | `soil-intelligence.warning.acknowledged` | `warningId, fieldId` | Dashboard - aktualizacja UI |
| 8 | `soil-intelligence.zones.computed` | `analysisId, fieldId, zoneCount` | Mapa stref, precision-ag |
| 9 | `soil-intelligence.narrative.generated` | `insightId, analysisId, fieldId, tier` | Dashboard, raport PDF |
| 10 | `soil-intelligence.scenario.computed` | `scenarioId, analysisId, fieldId, strategy, roiPct` | Dashboard, porownywarka scenariuszy |
| 11 | `soil-intelligence.recovery-plan.created` | `planId, analysisId, fieldId, degradationType, totalCostPlnPerHa` | Dashboard, harmonogram prac |

### 5.2 Zdarzenia integracyjne (emitowane do innych bounded contextow)

| # | Nazwa zdarzenia | Payload | Docelowy kontekst | Opis |
|---|----------------|---------|-------------------|------|
| 12 | `soil-intelligence.vra-map.requested` | `analysisId, fieldId, nutrient` | `precision-ag` | Zadanie wygenerowania mapy zmiennego dawkowania (VRA) na podstawie stref CEC |
| 13 | `soil-intelligence.product-basket.requested` | `analysisId, fieldId, scenarioId` | `marketplace` | Zadanie stworzenia koszyka produktow do zakupu na podstawie scenariusza optymalizacji |

### 5.3 Typy CEC Management Zone (rozszerzenie)

```typescript
type CecManagementZoneType = 'cec_low' | 'cec_medium' | 'cec_high' | 'cec_mosaic';
```

Uzywane do budowy stref zarzadzania opartych o klasyfikacje CEC. Typ `cec_mosaic` oznacza strefę o mieszanej, niejednorodnej pojemnosci sorpcyjnej.

---

## 6. Reguly biznesowe i algorytmy

### 6.1 Klasyfikacja CEC determinuje strategie dawkowania

```
CEC < 10 me/100g  → frequent_small  (czeste male dawki, unikac wymywania)
CEC 10-15 me/100g → standard        (standardowe dawkowanie)
CEC > 15 me/100g  → large_single    (mozliwe jednorazowe duze dawki)
```

Ta regula jest egzekwowana na poziomie tworzenia `CecZone` i propagowana do kontekstu `precision-ag` przez zdarzenie `VRA_MAP_REQUESTED`.

### 6.2 Ramowka BCSR vs sufficiency_level

Uzytkownik (lub agronom) moze przelaczac miedzy ramowkami analitycznymi. Zmiana ramowki powoduje natychmiastowy przelicznik `deviationsFromIdeal` w agregacie `SoilAnalysis` (komenda `switchFramework()`).

- **BCSR**: Precyzyjna, dominujaca w Europie. Waskie zakresy idealnych proporcji.
- **sufficiency_level**: Szersza tolerancja, popularna w USA. Mniej restrykcyjna klasyfikacja.

### 6.3 Soil Health Score - nie srednio arytmetyczne

Wynik zdrowia gleby to **srednia wazona** a nie arytmetyczna. CEC Balance ma najwyzsza wage (25%) bo jest najlepszym predyktorem dlugookresowego zdrowia gleby.

### 6.4 Magnez - krytyczny kation

Niedobor Mg ma najwyzszy szacowany wplyw finansowy (380-900 PLN/ha) i jest najczestszym problemem na polskich glebach rolnych. System priorytetyzuje ostrzezenia o Mg.

### 6.5 Deduplikacja narracji AI

`NarrativeInsight.inputHash` zapobiega wielokrotnemu generowaniu narracji dla tych samych danych wejsciowych. Jesli hash sie nie zmienil, narracja nie jest regenerowana (oszczednosc kosztow Claude API).

### 6.6 Optimistic locking

Agregat `SoilAnalysis` uzywa pola `version` do optimistic locking. Kazda komenda inkrementuje wersje, co zapobiega konfliktom przy wspolbieznym zapisie do Firestore.

---

## 7. Punkty integracji z innymi kontekstami

### 7.1 Mapa integracji

```
                                   ┌────────────────┐
                                   │  farm-management│
                                   │ (FieldId,FarmId,│
                                   │ ManagementZoneId)│
                                   └───────┬────────┘
                                           │
                          ┌────────────────┼──────────────┐
                          │                │              │
                  ┌───────▼──────┐  ┌──────▼──────┐ ┌────▼────┐
                  │   sampling   │  │  laboratory  │ │ advisory│
                  │(SamplePoint  │  │(LabOrderId,  │ │(Claude  │
                  │ ↔ lab samples)│  │ timestamps)  │ │  API)   │
                  └───────┬──────┘  └──────┬──────┘ └────▲────┘
                          │                │              │
                     ┌────▼────────────────▼──────────────┴────┐
                     │        SOIL-INTELLIGENCE                 │
                     │          (CORE DOMAIN)                   │
                     └──┬──────────────┬──────────────────┬────┘
                        │              │                  │
                  ┌─────▼────┐  ┌──────▼──────┐  ┌───────▼──────┐
                  │precision- │  │ marketplace  │  │ notifications│
                  │   ag      │  │(koszyk       │  │(alerty o     │
                  │(VRA maps, │  │ produktow)   │  │ degradacji,  │
                  │ dawkowanie)│  │              │  │ gotowosci)   │
                  └───────────┘  └─────────────┘  └──────────────┘
```

### 7.2 Szczegoly integracji

| Kontekst | Kierunek | Dane / Zdarzenia | Opis |
|----------|----------|-----------------|------|
| `farm-management` | SI **konsumuje** | `FieldId`, `FarmId`, `ManagementZoneId` | Identyfikatory pol i stref z kontekstu zarzadzania gospodarstwem |
| `sampling` | SI **konsumuje** i **produkuje** | `SamplePoint` ↔ lab samples, `LabOrderId` | Punkty poboru prob sa wspoldzielone miedzy kontekstami |
| `laboratory` | SI **konsumuje** | `LabOrderId`, timestamps przetwarzania | Wyniki analiz laboratoryjnych wplywaja do SoilAnalysis |
| `precision-ag` | SI **produkuje** | `VRA_MAP_REQUESTED` event, strategie dawkowania | Soil Intelligence zleca generowanie map zmiennego dawkowania |
| `marketplace` | SI **produkuje** | `PRODUCT_BASKET_REQUESTED` event | Scenariusze optymalizacji generuja koszyki produktow do zakupu |
| `notifications` | SI **produkuje** | `WARNING_DETECTED`, `ANALYSIS_READY` events | Ostrzezenia o degradacji i gotowe analizy triggeruja powiadomienia (push, SMS, email) |
| `advisory` | SI **konsumuje** | `NarrativeInsight` (Claude API) | AI generuje narracje na podstawie danych z analizy |

---

## 8. Testy

### 8.1 Istniejace testy (`value-objects.test.ts`)

| Testowany obiekt | Liczba testow | Zakres |
|-----------------|--------------|--------|
| `CecClassification` | 12 | Wszystkie 5 klas CEC, granice progow, kolory, implikacje, zachowanie wartosci |
| `SoilHealthScore` | 9 | Oceny A-E, granice ocen, wazona srednia, walidacja sub-scores, regionalPercentile |
| `CationSaturation` | 6 | Tworzenie, totalBaseSaturation, hydrogenPct, walidacja granic, walidacja sumy |
| `CationSaturation.deviationsFromIdeal()` | 4 | 4 odchylenia BCSR, optymalnosc, Ca nadmiar (severe), Mg niedobor (moderate) |
| `DeviationFromIdeal` | 7 | Optimal (deviation=0), niedobor, nadmiar, minor severity, wplyw finansowy null/non-null, severe > minor |
| **Razem** | **38** | Value objects - pelne pokrycie |

### 8.2 Brakujace testy (do implementacji)

- Testy encji: `SoilAnalysis` (aggregate root lifecycle), `DegradationWarning.detect()`, `RecoveryPlan`, `OptimizationScenario`
- Testy integracyjne: Firestore repositories (po implementacji infrastruktury)
- Testy zdarzen: weryfikacja poprawnosci emitowanych eventow

---

## 9. Znane luki i status implementacji

### 9.1 Macierz kompletnosci

| Warstwa | Status | Pliki | Uwagi |
|---------|--------|-------|-------|
| **Domain: Entities** | KOMPLETNA | 7 encji + index.ts | SoilAnalysis (AR), SamplePoint, CecZone, DegradationWarning, NarrativeInsight, OptimizationScenario, RecoveryPlan |
| **Domain: Value Objects** | KOMPLETNA | 5 VO + index.ts | CationSaturation, CecClassification, DeviationFromIdeal, SoilHealthScore, FinancialImpact |
| **Domain: Events** | KOMPLETNA | 13 typow + payloads + union type | Wszystkie zdarzenia zdefiniowane z typed interfaces |
| **Domain: Testy** | CZESCIOWA | 38 testow (tylko VO) | Brak testow dla encji i aggregate root |
| **Application: Commands** | PUSTA | 0 plikow | Brak command handlers (np. CreateAnalysisCommand, ComputeScoreCommand) |
| **Application: Queries** | PUSTA | 0 plikow | Brak query handlers (np. GetAnalysisQuery, ListWarningsQuery) |
| **Application: Services** | PUSTA | 0 plikow | Brak application services (np. NarrativeGenerationService) |
| **Infrastructure: Repos** | PUSTA | 0 plikow | Brak Firestore repository implementations |
| **Infrastructure: HTTP** | PUSTA | 0 plikow | Brak Cloud Functions (REST API endpoints) |
| **Infrastructure: Events** | PUSTA | 0 plikow | Brak event bus / Pub/Sub adapters |

### 9.2 Priorytetowe luki do zamkniecia (P0)

1. **Command Handlers** - `CreateSoilAnalysisHandler`, `CompleteAnalysisHandler`, `AcknowledgeWarningHandler`, `SwitchFrameworkHandler`
2. **Query Handlers** - `GetAnalysisForFieldQuery`, `ListWarningsQuery`, `ListScenariosQuery`
3. **Firestore Repository** - `FirestoreSoilAnalysisRepository` implementujacy `SoilAnalysisRepository` port
4. **Cloud Functions** - HTTPS callable functions do tworzenia i odpytywania analiz
5. **Event dispatching** - Mechanizm emitowania zdarzen domenowych do Pub/Sub lub Firestore triggers

### 9.3 Luki P1

6. **NarrativeGenerationService** - Integracja z Claude API do generowania narracji
7. **ScenarioComputationService** - Logika obliczania scenariuszy optymalizacji
8. **RecoveryPlanGenerationService** - Automatyczne generowanie planow naprawczych na podstawie wykrytych degradacji
9. **Testy encji** - Unit tests dla SoilAnalysis lifecycle, DegradationWarning.detect()
10. **Testy integracyjne** - Repository tests z Firestore emulator

### 9.4 Luki P2

11. **CecZone spatial computation** - Algorytm budowy stref CEC na podstawie punktow pomiarowych (wymaga Turf.js / spatial processing)
12. **VRA map generation pipeline** - End-to-end flow od soil analysis do gotowej mapy VRA
13. **Regional percentile computation** - Porownanie wyniku z innymi polami w regionie (wymaga wystarczajacej ilosci danych)
14. **Freemium limits** - Limity per plan (np. max 3 analizy w wersji free)

---

## 10. Podsumowanie

Soil Intelligence to CORE DOMAIN platformy Meteotrack z kompletna warstwa domenowa gotowa do budowy warstw aplikacji i infrastruktury. Model domenowy jest bogaty i dobrze przetestowany na poziomie value objects. Nastepny krok to implementacja command/query handlers i repozytoriow Firestore, co odblokuje integracje z precision-ag, marketplace i notifications.

**Metryki kodu**:
- 18 plikow TypeScript w warstwie domenowej
- 7 encji (w tym 1 aggregate root)
- 5 value objects
- 13 zdarzen domenowych (11 wewnetrznych + 2 integracyjne)
- 38 testow jednostkowych (value objects)
- 0 plikow w warstwie aplikacji i infrastruktury
