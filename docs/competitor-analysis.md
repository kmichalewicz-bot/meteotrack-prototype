# Analiza konkurencji AgriTech - Zestawienie funkcjonalnosci

Data: 2026-02-03

## Platformy

| # | Platforma | URL | Kraj |
|---|-----------|-----|------|
| 1 | OneSoil | onesoil.ai | Bialorus/Global |
| 2 | SatAgro | satagro.pl | Polska |
| 3 | Cropwise | cropwise.com | Szwajcaria (Syngenta)/Global |
| 4 | Nirby | nirby.ai | Polska |
| 5 | eAgronom | eagronom.com | Estonia |
| 6 | Agrivi | agrivi.com | Chorwacja |
| 7 | Agrinavia | agrinavia.com | Dania |
| 8 | CropX | cropx.com | Izrael/Global |

---

## Tabela porownawcza funkcjonalnosci

### 1. Mapy satelitarne i indeksy wegetacyjne

| Funkcja | OneSoil | SatAgro | Cropwise | Nirby | eAgronom | Agrivi | Agrinavia | CropX |
|---------|---------|---------|----------|-------|----------|--------|-----------|-------|
| NDVI | Tak | Tak | Tak (Imagery) | Tak (absolutny + kontrastowy) | - | Tak | - | Tak |
| NDRE | - | Tak | - | - | - | - | - | Tak |
| Czestotliwosc aktualizacji | co kilka dni (Sentinel) | zalezna od zachmurzenia | - | co 3-5 dni | - | - | - | Tak (z AI) |
| Strefy produktywnosci | Tak (B2B: low/med/high) | Tak (strefy zarzadzania) | - | Tak (sezonowe) | - | - | - | - |
| Dane historyczne | od 2017 (B2B) | od 2002 (wykresy) | - | 15+ lat | - | - | - | Tak |
| Wysoka rozdzielczosc (Planet/inny) | - | Tak (3m, Planet Labs - Premium) | - | - | - | - | - | - |
| Rozpoznawanie upraw (AI) | Tak (12 upraw, F1: 0.92-0.96) | - | - | - | - | - | - | Tak (100+ typow upraw) |

### 2. Zarzadzanie polami

| Funkcja | OneSoil | SatAgro | Cropwise | Nirby | eAgronom | Agrivi | Agrinavia | CropX |
|---------|---------|---------|----------|-------|----------|--------|-----------|-------|
| Rysowanie pol na mapie | Tak | Tak | Tak | Tak | - | Tak | Tak | Tak |
| Import shapefile | Tak | Tak | - | Tak | - | - | Tak (ISOxml/Shape) | Tak |
| Auto-detekcja granic (AI) | Tak (1 klik, 5x5m) | - | - | - | - | - | - | - |
| Grupowanie pol | Tak (foldery, grupy) | - | - | Tak (grupy funkcyjne) | - | Tak (multi-farm) | - | Tak |
| Sezony | Tak (Season 2026) | Tak | - | Tak | - | Tak | Tak | Tak |

### 3. Zmianowanie (Crop Rotation)

| Funkcja | OneSoil | SatAgro | Cropwise | Nirby | eAgronom | Agrivi | Agrinavia | CropX |
|---------|---------|---------|----------|-------|----------|--------|-----------|-------|
| Planowanie zmianowania | Tak (auto-alokacja) | - | - | Tak (uprawy glowne, poplony, resztki) | - | Tak | Tak | Tak |
| Historia zmianowania | - | Tak (dane historyczne) | - | Tak | - | Tak | Tak | Tak |

### 4. Mapy aplikacyjne (VRA)

| Funkcja | OneSoil | SatAgro | Cropwise | Nirby | eAgronom | Agrivi | Agrinavia | CropX |
|---------|---------|---------|----------|-------|----------|--------|-----------|-------|
| Mapy dawkowania zmiennego | Tak (VRT) | Tak (Professional+) | Tak (Planting) | Tak (auto + manual) | - | - | Tak (modul) | - |
| Kompatybilnosc z maszynami | Tak (upload equipment files) | Tak (John Deere + inne) | - | Tak (ISOxml v3/v4) | - | - | Tak (ISOxml, John Deere OC) | Tak |
| Optymalizacja nawozenia | - | Tak | - | Tak (N, P2O5, K2O, MgO, CaO) | - | - | Tak | Tak |

### 5. Pogoda

| Funkcja | OneSoil | SatAgro | Cropwise | Nirby | eAgronom | Agrivi | Agrinavia | CropX |
|---------|---------|---------|----------|-------|----------|--------|-----------|-------|
| Prognoza pogody | Tak | Tak | - | Tak (7 dni) | - | Tak | - | Tak (stacje WS) |
| Dane historyczne (temp/opady) | Tak (GDD, opady skumulowane) | Tak (od 2002) | - | Tak | - | - | - | Tak |
| Integracja stacji meteo (IoT) | - | Tak (Premium) | - | Tak (Metos API) | - | Tak (IoT) | - | Tak (wlasne stacje WS) |
| Alarmy pogodowe | - | Tak | - | - | - | - | - | - |
| Suma temperatur efektywnych (GDD) | Tak | Tak | - | - | - | - | - | Tak (modele fenologiczne) |

### 6. Scouting / Notatki polowe

| Funkcja | OneSoil | SatAgro | Cropwise | Nirby | eAgronom | Agrivi | Agrinavia | CropX |
|---------|---------|---------|----------|-------|----------|--------|-----------|-------|
| Notatki polowe | Tak (Notes + zdjecia) | Tak (dziennik wydarzen) | Tak (Operations) | Tak (raporty pracy) | - | Tak | Tak (Mobile) | Tak |
| Zdjecia w terenie | Tak | - | - | - | - | Tak | Tak (Mobile) | - |
| Scouting mobilny | Tak (iOS/Android) | Tak (Android, iOS) | Tak | - | - | Tak | Tak (Mobile 2.0) | Tak |

### 7. Analiza gleby

| Funkcja | OneSoil | SatAgro | Cropwise | Nirby | eAgronom | Agrivi | Agrinavia | CropX |
|---------|---------|---------|----------|-------|----------|--------|-----------|-------|
| Optymalizacja prob glebowych | - | Tak (Professional+) | - | Tak (wyznaczanie stref) | - | - | - | - |
| Wizualizacja wynikow analiz | - | Tak (integracja z kontem) | - | Tak (import, procesowanie) | - | - | - | Tak |
| Sensory glebowe (IoT) | - | - | - | - | - | - | - | Tak (SV: wilgotnosc, temp, EC, zasolenie) |
| Dron do badan gleby | - | - | - | Tak (autonomiczny, patent 15+ krajow) | - | - | - | - |
| Korekta gleby (wapnowanie, pH) | - | - | - | Tak (N, Ca, pH) | - | - | - | - |
| Czujnik azotanow in-field | - | - | - | - | - | - | - | Tak (w rozwoju 2025/26) |

### 8. Nawadnianie / Gospodarka wodna

| Funkcja | OneSoil | SatAgro | Cropwise | Nirby | eAgronom | Agrivi | Agrinavia | CropX |
|---------|---------|---------|----------|-------|----------|--------|-----------|-------|
| Zarzadzanie nawadnianiem | - | Tak (beta) | - | - | - | - | - | Tak (glowna specjalizacja) |
| Monitoring zuzycia wody | - | Tak (deficyt wodny) | - | - | - | - | - | Tak |
| Sensory ET (ewapotranspiracja) | - | - | - | - | - | - | - | Tak (linia ET) |
| Efluenty / pompy | - | - | - | - | - | - | - | Tak |

### 9. Raporty i compliance

| Funkcja | OneSoil | SatAgro | Cropwise | Nirby | eAgronom | Agrivi | Agrinavia | CropX |
|---------|---------|---------|----------|-------|----------|--------|-----------|-------|
| Eksport raportow | - | Tak (format standard) | - | Tak (Excel, shapefile) | - | Tak | Tak | Tak |
| Analiza oplacalnosci | - | Tak (beta) | - | Tak (break-even, marza) | - | Tak (budget tracking) | - | Tak (koszty, EU) |
| Compliance / warunkowosc | - | Tak (Expert: normy, ekoschematow) | - | Tak (dokumentacja zabiegow) | - | Tak (CSRD, Green Claims) | - | Tak |
| Sledzenie kosztow | - | - | Tak (Financials) | Tak (maszyny, uslugi, nawozy, nasiona) | - | Tak | - | Tak |
| Carbon credits | - | - | - | - | Tak (Verra VM0042) | - | - | - |

### 10. Mobile

| Funkcja | OneSoil | SatAgro | Cropwise | Nirby | eAgronom | Agrivi | Agrinavia | CropX |
|---------|---------|---------|----------|-------|----------|--------|-----------|-------|
| iOS | Tak | Tak | Tak | - | - | Tak | Tak (Mobile 2.0) | Tak |
| Android | Tak | Tak | Tak | - | - | Tak | Tak (Mobile 2.0) | Tak |
| Offline | - | - | - | - | - | - | - | - |

### 11. AI / Automatyzacja

| Funkcja | OneSoil | SatAgro | Cropwise | Nirby | eAgronom | Agrivi | Agrinavia | CropX |
|---------|---------|---------|----------|-------|----------|--------|-----------|-------|
| AI rekomendacje | Tak (auto crop allocation) | - | Tak (Seed Selector, Spray Assist) | Tak (auto dawkowanie nawozow) | - | Tak (ML agents) | - | Tak (modele chorobowe, fenologiczne) |
| Automatyczne alarmy | - | Tak (temp, rozwoj, opady) | - | - | - | - | - | Tak (risk monitoring) |
| Szacowanie plonow | Tak (B2B: Biomass Score) | Tak (beta) | - | - | - | Tak | - | - |

### 12. Integracje

| Funkcja | OneSoil | SatAgro | Cropwise | Nirby | eAgronom | Agrivi | Agrinavia | CropX |
|---------|---------|---------|----------|-------|----------|--------|-----------|-------|
| John Deere | - | Tak (Operations Center) | - | - | - | - | Tak (Operations Center) | Tak |
| API dla partnerow | Tak (B2B: GeoJSON, GeoServer, GeoTIFF) | - | - | - | - | - | - | Tak |
| IoT sensory | - | Tak (Premium) | - | Tak (Metos) | - | Tak (AGRIVI IoT) | - | Tak (wlasne + third-party) |
| ERP | - | - | - | - | - | Tak (integracja ERP) | - | - |

### 13. Wspolpraca / Multi-user

| Funkcja | OneSoil | SatAgro | Cropwise | Nirby | eAgronom | Agrivi | Agrinavia | CropX |
|---------|---------|---------|----------|-------|----------|--------|-----------|-------|
| Workspace / zaproszenia | Tak | - | - | Tak (role, uprawnienia) | - | Tak (200+ growerow) | - | Tak (udostepnianie partnerom) |
| Zarzadzanie pracownikami | - | - | - | Tak (profile, stawki, harmonogramy) | - | Tak (workforce) | - | Tak |

### 14. Sustainability / Carbon

| Funkcja | OneSoil | SatAgro | Cropwise | Nirby | eAgronom | Agrivi | Agrinavia | CropX |
|---------|---------|---------|----------|-------|----------|--------|-----------|-------|
| Carbon credits | - | - | - | - | Tak (Verra, CEE) | - | - | - |
| Sustainability scoring | - | - | Tak (Sustainability tool) | - | Tak (soil health) | Tak (CSRD compliance) | - | - |
| Rolnictwo weglowe | - | Tak (Expert: Ekoschematow) | - | - | Tak (regenerative agriculture) | - | - | - |

---

## Cenniki (gdzie dostepne)

### SatAgro
| Plan | Cena | Funkcje |
|------|------|---------|
| Starter | Gratis | 1 pole do 50 ha, wszystkie narzedzia |
| Professional | 20 PLN/ha/rok | Monitoring, strefy zarzadzania, mapy aplikacyjne, opt. badan gleby |
| Premium | 30 PLN/ha/rok | Professional + Planet Labs 3m, IoT, doradztwo |
| Expert | 40 PLN/ha/rok | Premium + warunkowosc, ekoschematow, rentownosc |

### Nirby
| Tier | Cena |
|------|------|
| do 50 ha | 50 EUR/ha |
| do 200 ha | 40 EUR/ha |
| powyzej 200 ha | 30 EUR/ha |

### OneSoil
- Darmowe (free app, zero ads)
- B2B/Pro: elastyczny cennik na zapytanie

### Cropwise / Agrivi / Agrinavia / CropX / eAgronom
- Cennik na zapytanie / indywidualny

---

## Unikalne cechy kazdej platformy

| Platforma | Unikalna cecha |
|-----------|----------------|
| **OneSoil** | Darmowa aplikacja, auto-detekcja granic pol AI, 12 typow upraw z ML |
| **SatAgro** | Najstarszy gracz (od 2015), Planet Labs 3m, kompleksowe plany nawozenia |
| **Cropwise** | Syngenta ecosystem (Seed Selector, Spray Assist, Commodity Pro), 70M+ ha |
| **Nirby** | Jedyny na swiecie dron do badan gleby w real-time (patent 15+ krajow) |
| **eAgronom** | Carbon credits (Verra VM0042), sustainable farmer loans, 2.5M+ ha |
| **Agrivi** | Food supply chain traceability (AGRIVI Food), CSRD compliance |
| **Agrinavia** | Specjalizacja w Skandynawii/Baltyce, silna integracja John Deere OC |
| **CropX** | Hardware IoT (sensory glebowe, ET, stacje meteo), 70+ krajow, 100+ upraw |
