# Modul: Plan zasiewow (Sowing Plan)

## Opis
Modul Plan zasiewow umozliwia rolnikowi zarzadzanie planem upraw na wszystkich polach w ramach sezonu.
Obsluguje pelny cykl zycia: od planowania przez zasianie do zbiorow.

## Sciezka: `/sowing`

## Glowne funkcje

### 1. Wybor sezonu
- 5 sezonow dostepnych: 2 wstecz, biezacy, 1 do przodu
- Format: "2025/26" (siew jesien 2025, zbiory lato 2026)

### 2. Widoki
- **Tabela** — lista pol z uprawami, inline edycja
- **Mapa** — kolorowa mapa pol wedlug uprawy + wykresy arealu
- **Os czasu** — timeline sezonu

### 3. Filtrowanie
- Filtr po uprawie (dropdown z unikalnymi uprawami w sezonie)

### 4. Workflow statusu planu
```
Szkic -> W akceptacji -> Zatwierdzony -> Aktywny -> Zakonczony
```
- Mozliwosc cofniecia do szkicu z podaniem powodu
- Edycja mozliwa tylko w statusie "Szkic"

### 5. Tabela upraw
Kolumny: POLE | UPRAWA | ODMIANA | GRUPA | STATUS | SIEW | HA
- Inline edit row: zmiana uprawy, odmiany (z rekomendacjami COBORU), statusu, daty siewu
- Walidacja zmianowania (rotation-rules)
- Ostrzezenia o powtarzaniu zboz po zbozach

### 6. Dzielenie pol (Field Partitions)
- Pole moze byc podzielone na partycje w danym sezonie
- Kazda partycja ma wlasna uprawe, areal i granice

### 7. Eksport
- Excel (xlsx) z danymi zasiewow
- PDF z podsumowaniem planu

### 8. Podsumowanie (Summary Cards)
- Pol ogolnie / Z planem / Bez planu
- Grup upraw / Laczny areal / Areal z planem

### 9. Porownanie sezonow
- Wykres porownawczy rok-do-roku

## Katalog upraw (17 pozycji)

| Uprawa | Grupa | Ozima | Siew | Zbiory |
|--------|-------|-------|------|--------|
| Pszenica ozima | cereals | tak | wrz | lip |
| Pszenica jara | cereals | nie | mar | sie |
| Jeczmien ozimy | cereals | tak | wrz | cze |
| Jeczmien jary | cereals | nie | mar | lip |
| Rzepak ozimy | oilseeds | tak | sie | lip |
| Kukurydza | cereals | nie | kwi | paz |
| Burak cukrowy | root_crops | nie | mar | paz |
| Ziemniak | root_crops | nie | kwi | wrz |
| Groch | legumes | nie | mar | lip |
| Bobik | legumes | nie | mar | sie |
| Lucerna | legumes | nie | kwi | wrz |
| Zyto ozime | cereals | tak | wrz | lip |
| Owies | cereals | nie | mar | sie |
| Trawa (TUZ) | grasses | nie | kwi | paz |
| Facelia | other | nie | sie | paz |
| Gorczyca | other | nie | sie | paz |
| Pszenica orkiszowa | cereals | tak | paz | lip |

## Statusy uprawy
- `planned` — zaplanowana
- `sown` — zasiany
- `growing` — rosnie
- `harvested` — zebrana
- `failed` — nieudana

## Grupy upraw
- `cereals` — Zboza
- `oilseeds` — Oleiste
- `root_crops` — Okopowe
- `legumes` — Straczkowe
- `grasses` — Trawy
- `other` — Inne

## Komponenty (`_components/`)
- `sowing-header.tsx` — naglowek z filtrami i selektorem widoku
- `sowing-summary-cards.tsx` — karty KPI
- `sowing-table.tsx` — tabela z sortowaniem
- `sowing-inline-edit-row.tsx` — wiersz edycji uprawy (crop select, variety, COBORU)
- `sowing-crop-map.tsx` — mapa pol kolorowana wedlug uprawy
- `sowing-area-charts.tsx` — wykresy arealu wedlug grupy
- `sowing-group-breakdown.tsx` — rozklad grup i statusow
- `sowing-season-comparison.tsx` — porownanie sezonow
- `sowing-timeline.tsx` — os czasu sezonu
- `sowing-plan-status-bar.tsx` — pasek statusu workflow

## Dane mockowe (sezon 2025/26)

| Pole | Uprawa | Odmiana | Grupa | Status | Ha |
|------|--------|---------|-------|--------|----|
| Laki | Trawa (TUZ) | Mieszanka traw | grasses | growing | 15.0 |
| Pole Centralne | Pszenica ozima | Hondia | cereals | growing | 35.0 |
| Pole Dolne | Kukurydza | P9903 | cereals | sown | 28.0 |
| Pole Polnocne | Jeczmien jary | Planet | cereals | sown | 22.0 |
| Pole Poludniowe | Rzepak ozimy | Ambassador | oilseeds | growing | 28.0 |
| Pole przy Drodze | Burak cukrowy | Lentana KWS | root_crops | growing | 38.0 |
| Pole przy Rzece | Kukurydza | Ronaldinio | cereals | growing | 32.0 |
| Pole za Lasem | Rzepak ozimy | DK Exstorm | oilseeds | growing | 35.0 |
| Pole Zachodnie | Pszenica ozima | Artist | cereals | growing | 42.0 |

**Lacznie:** 9 pol, 275 ha, 4 grupy upraw
