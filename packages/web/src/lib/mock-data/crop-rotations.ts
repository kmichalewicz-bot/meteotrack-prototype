import type { CropRotationEntry } from './types';

export const mockCropRotations: CropRotationEntry[] = [
  // ===== f1 — Pole Zachodnie (42 ha) =====
  { id: 'cr-f1-2122', field_id: 'f1', season: '2021/22', seasonType: 'main', crop: 'Jeczmien jary', variety: 'Planet', cropGroup: 'cereals', status: 'harvested', sowing_date: '2022-03-18', harvest_date: '2022-07-25', yield_dt_ha: 48 },
  { id: 'cr-f1-2223', field_id: 'f1', season: '2022/23', seasonType: 'main', crop: 'Rzepak ozimy', variety: 'DK Exstorm', cropGroup: 'oilseeds', status: 'harvested', sowing_date: '2022-08-20', harvest_date: '2023-07-12', yield_dt_ha: 38 },
  { id: 'cr-f1-2324', field_id: 'f1', season: '2023/24', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Artist', cropGroup: 'cereals', status: 'harvested', sowing_date: '2023-09-28', harvest_date: '2024-07-20', yield_dt_ha: 72 },
  { id: 'cr-f1-2425', field_id: 'f1', season: '2024/25', seasonType: 'main', crop: 'Kukurydza', variety: 'P9903', cropGroup: 'cereals', status: 'harvested', sowing_date: '2025-04-15', harvest_date: '2025-10-08', yield_dt_ha: 95 },
  { id: 'cr-f1-2526', field_id: 'f1', season: '2025/26', seasonType: 'main', crop: 'Jeczmien jary', variety: 'Planet', cropGroup: 'cereals', status: 'growing', sowing_date: '2026-03-12' },
  { id: 'cr-f1-2627', field_id: 'f1', season: '2026/27', seasonType: 'main', crop: 'Rzepak ozimy', variety: 'DK Exstorm', cropGroup: 'oilseeds', status: 'planned' },

  // ===== f2 — Pole za Lasem (35 ha) =====
  { id: 'cr-f2-2122', field_id: 'f2', season: '2021/22', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Hondia', cropGroup: 'cereals', status: 'harvested', sowing_date: '2021-10-05', harvest_date: '2022-07-18', yield_dt_ha: 65 },
  { id: 'cr-f2-2223', field_id: 'f2', season: '2022/23', seasonType: 'main', crop: 'Kukurydza', variety: 'Ronaldinio', cropGroup: 'cereals', status: 'harvested', sowing_date: '2023-04-20', harvest_date: '2023-10-05', yield_dt_ha: 88 },
  { id: 'cr-f2-2324', field_id: 'f2', season: '2023/24', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Artist', cropGroup: 'cereals', status: 'harvested', sowing_date: '2023-10-02', harvest_date: '2024-07-22', yield_dt_ha: 70 },
  { id: 'cr-f2-2425', field_id: 'f2', season: '2024/25', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Hondia', cropGroup: 'cereals', status: 'harvested', sowing_date: '2024-09-30', harvest_date: '2025-07-15', yield_dt_ha: 58, notes: 'Spadek plonu — zboza po zbozach' },
  { id: 'cr-f2-2526', field_id: 'f2', season: '2025/26', seasonType: 'main', crop: 'Rzepak ozimy', variety: 'DK Exstorm', cropGroup: 'oilseeds', status: 'growing', sowing_date: '2025-08-18' },
  { id: 'cr-f2-2627', field_id: 'f2', season: '2026/27', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Artist', cropGroup: 'cereals', status: 'planned' },

  // ===== f3 — Pole Dolne (28 ha) — Cykl: Z roslina straczkowa 5-letni =====
  // Rzepak → Pszenica → Kukurydza → Groch → Pszenica (powtarza sie)
  { id: 'cr-f3-2122', field_id: 'f3', season: '2021/22', seasonType: 'main', crop: 'Groch', variety: 'Batuta', cropGroup: 'legumes', status: 'harvested', sowing_date: '2022-03-15', harvest_date: '2022-07-10', yield_dt_ha: 32 },
  { id: 'cr-f3-2223', field_id: 'f3', season: '2022/23', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Arkadia', cropGroup: 'cereals', status: 'harvested', sowing_date: '2022-10-01', harvest_date: '2023-07-20', yield_dt_ha: 76, notes: 'Wyzszy plon po straczkowych' },
  { id: 'cr-f3-2324', field_id: 'f3', season: '2023/24', seasonType: 'main', crop: 'Rzepak ozimy', variety: 'Ambassador', cropGroup: 'oilseeds', status: 'harvested', sowing_date: '2023-08-18', harvest_date: '2024-07-08', yield_dt_ha: 38 },
  { id: 'cr-f3-2425', field_id: 'f3', season: '2024/25', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Artist', cropGroup: 'cereals', status: 'harvested', sowing_date: '2024-09-28', harvest_date: '2025-07-18', yield_dt_ha: 72 },
  { id: 'cr-f3-2526', field_id: 'f3', season: '2025/26', seasonType: 'main', crop: 'Kukurydza', variety: 'P9903', cropGroup: 'cereals', status: 'sown', sowing_date: '2026-04-18' },
  { id: 'cr-f3-2627', field_id: 'f3', season: '2026/27', seasonType: 'main', crop: 'Groch', variety: 'Batuta', cropGroup: 'legumes', status: 'planned' },

  // ===== f4 — Pole przy Drodze (38 ha) — Cykl: Oziminy intensywne =====
  // Rzepak → Pszenica → Burak → Pszenica (powtarza sie)
  { id: 'cr-f4-2122', field_id: 'f4', season: '2021/22', seasonType: 'main', crop: 'Rzepak ozimy', variety: 'DK Exstorm', cropGroup: 'oilseeds', status: 'harvested', sowing_date: '2021-08-18', harvest_date: '2022-07-08', yield_dt_ha: 40 },
  { id: 'cr-f4-2223', field_id: 'f4', season: '2022/23', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Artist', cropGroup: 'cereals', status: 'harvested', sowing_date: '2022-10-01', harvest_date: '2023-07-18', yield_dt_ha: 74 },
  { id: 'cr-f4-2324', field_id: 'f4', season: '2023/24', seasonType: 'main', crop: 'Burak cukrowy', variety: 'Lentana KWS', cropGroup: 'root_crops', status: 'harvested', sowing_date: '2024-03-25', harvest_date: '2024-10-20', yield_dt_ha: 680, notes: 'Plon w dt/ha korzeni' },
  { id: 'cr-f4-2425', field_id: 'f4', season: '2024/25', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Hondia', cropGroup: 'cereals', status: 'harvested', sowing_date: '2024-10-03', harvest_date: '2025-07-22', yield_dt_ha: 62 },
  { id: 'cr-f4-2526', field_id: 'f4', season: '2025/26', seasonType: 'main', crop: 'Rzepak ozimy', variety: 'DK Exstorm', cropGroup: 'oilseeds', status: 'growing', sowing_date: '2025-08-15' },
  // f4 split in 2026/27: 20 ha Pszenica + 18 ha Rzepak
  { id: 'cr-f4-2627-a', field_id: 'f4', season: '2026/27', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Artist', cropGroup: 'cereals', status: 'planned', partition_id: 'fp-f4-2627-a' },
  { id: 'cr-f4-2627-b', field_id: 'f4', season: '2026/27', seasonType: 'main', crop: 'Rzepak ozimy', variety: 'DK Exstorm', cropGroup: 'oilseeds', status: 'planned', partition_id: 'fp-f4-2627-b' },

  // ===== f5 — Pole Polnocne (22 ha) =====
  { id: 'cr-f5-2122', field_id: 'f5', season: '2021/22', seasonType: 'main', crop: 'Owies', variety: 'Bingo', cropGroup: 'cereals', status: 'harvested', sowing_date: '2022-03-20', harvest_date: '2022-08-10', yield_dt_ha: 42 },
  { id: 'cr-f5-2223', field_id: 'f5', season: '2022/23', seasonType: 'main', crop: 'Groch', variety: 'Batuta', cropGroup: 'legumes', status: 'harvested', sowing_date: '2023-03-18', harvest_date: '2023-07-12', yield_dt_ha: 28 },
  { id: 'cr-f5-2324', field_id: 'f5', season: '2023/24', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Artist', cropGroup: 'cereals', status: 'harvested', sowing_date: '2023-09-25', harvest_date: '2024-07-20', yield_dt_ha: 78 },
  { id: 'cr-f5-2425', field_id: 'f5', season: '2024/25', seasonType: 'main', crop: 'Kukurydza', variety: 'Ronaldinio', cropGroup: 'cereals', status: 'harvested', sowing_date: '2025-04-12', harvest_date: '2025-10-02', yield_dt_ha: 102 },
  { id: 'cr-f5-2526', field_id: 'f5', season: '2025/26', seasonType: 'main', crop: 'Jeczmien jary', variety: 'Planet', cropGroup: 'cereals', status: 'sown', sowing_date: '2026-03-15' },
  { id: 'cr-f5-2627', field_id: 'f5', season: '2026/27', seasonType: 'main', crop: 'Rzepak ozimy', variety: 'DK Exstorm', cropGroup: 'oilseeds', status: 'planned' },

  // ===== f6 — Laki (15 ha, TUZ) =====
  { id: 'cr-f6-2122', field_id: 'f6', season: '2021/22', seasonType: 'main', crop: 'Trawa (TUZ)', variety: 'Mieszanka traw', cropGroup: 'grasses', status: 'harvested', harvest_date: '2022-06-15', yield_dt_ha: 55 },
  { id: 'cr-f6-2223', field_id: 'f6', season: '2022/23', seasonType: 'main', crop: 'Trawa (TUZ)', variety: 'Mieszanka traw', cropGroup: 'grasses', status: 'harvested', harvest_date: '2023-06-12', yield_dt_ha: 52 },
  { id: 'cr-f6-2324', field_id: 'f6', season: '2023/24', seasonType: 'main', crop: 'Trawa (TUZ)', variety: 'Mieszanka traw', cropGroup: 'grasses', status: 'harvested', harvest_date: '2024-06-18', yield_dt_ha: 58 },
  { id: 'cr-f6-2425', field_id: 'f6', season: '2024/25', seasonType: 'main', crop: 'Trawa (TUZ)', variety: 'Mieszanka traw', cropGroup: 'grasses', status: 'harvested', harvest_date: '2025-06-10', yield_dt_ha: 54 },
  { id: 'cr-f6-2526', field_id: 'f6', season: '2025/26', seasonType: 'main', crop: 'Trawa (TUZ)', variety: 'Mieszanka traw', cropGroup: 'grasses', status: 'growing' },

  // ===== f7 — Pole Centralne (35 ha, farm-002) =====
  { id: 'cr-f7-2122', field_id: 'f7', season: '2021/22', seasonType: 'main', crop: 'Kukurydza', variety: 'P9903', cropGroup: 'cereals', status: 'harvested', sowing_date: '2022-04-18', harvest_date: '2022-10-05', yield_dt_ha: 92 },
  { id: 'cr-f7-2223', field_id: 'f7', season: '2022/23', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Hondia', cropGroup: 'cereals', status: 'harvested', sowing_date: '2022-10-05', harvest_date: '2023-07-22', yield_dt_ha: 68 },
  { id: 'cr-f7-2324', field_id: 'f7', season: '2023/24', seasonType: 'main', crop: 'Rzepak ozimy', variety: 'Ambassador', cropGroup: 'oilseeds', status: 'harvested', sowing_date: '2023-08-20', harvest_date: '2024-07-10', yield_dt_ha: 36 },
  { id: 'cr-f7-2425', field_id: 'f7', season: '2024/25', seasonType: 'main', crop: 'Groch', variety: 'Batuta', cropGroup: 'legumes', status: 'harvested', sowing_date: '2025-03-12', harvest_date: '2025-07-08', yield_dt_ha: 30 },
  { id: 'cr-f7-2526', field_id: 'f7', season: '2025/26', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Hondia', cropGroup: 'cereals', status: 'growing', sowing_date: '2025-10-02' },
  // f7 split in 2026/27: 15 ha Kukurydza + 20 ha Groch
  { id: 'cr-f7-2627-a', field_id: 'f7', season: '2026/27', seasonType: 'main', crop: 'Kukurydza', variety: 'P9903', cropGroup: 'cereals', status: 'planned', partition_id: 'fp-f7-2627-a' },
  { id: 'cr-f7-2627-b', field_id: 'f7', season: '2026/27', seasonType: 'main', crop: 'Groch', variety: 'Batuta', cropGroup: 'legumes', status: 'planned', partition_id: 'fp-f7-2627-b' },

  // ===== f8 — Pole Poludniowe (28 ha, farm-002) =====
  { id: 'cr-f8-2122', field_id: 'f8', season: '2021/22', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Arkadia', cropGroup: 'cereals', status: 'harvested', sowing_date: '2021-10-01', harvest_date: '2022-07-20', yield_dt_ha: 60 },
  { id: 'cr-f8-2223', field_id: 'f8', season: '2022/23', seasonType: 'main', crop: 'Burak cukrowy', variety: 'Lentana KWS', cropGroup: 'root_crops', status: 'harvested', sowing_date: '2023-03-22', harvest_date: '2023-10-18', yield_dt_ha: 650 },
  { id: 'cr-f8-2324', field_id: 'f8', season: '2023/24', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Artist', cropGroup: 'cereals', status: 'harvested', sowing_date: '2023-10-01', harvest_date: '2024-07-15', yield_dt_ha: 71 },
  { id: 'cr-f8-2425', field_id: 'f8', season: '2024/25', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Hondia', cropGroup: 'cereals', status: 'harvested', sowing_date: '2024-10-02', harvest_date: '2025-07-12', yield_dt_ha: 55, notes: 'Ponowne zboza — obnizony plon' },
  { id: 'cr-f8-2526', field_id: 'f8', season: '2025/26', seasonType: 'main', crop: 'Rzepak ozimy', variety: 'Ambassador', cropGroup: 'oilseeds', status: 'growing', sowing_date: '2025-08-15' },
  { id: 'cr-f8-2627', field_id: 'f8', season: '2026/27', seasonType: 'main', crop: 'Jeczmien jary', variety: 'Planet', cropGroup: 'cereals', status: 'planned' },

  // ===== f9 — Pole przy Rzece (32 ha, farm-002) — Cykl: Uproszczony 3-letni =====
  // Rzepak → Pszenica → Jeczmien (powtarza sie)
  { id: 'cr-f9-2122', field_id: 'f9', season: '2021/22', seasonType: 'main', crop: 'Jeczmien jary', variety: 'Planet', cropGroup: 'cereals', status: 'harvested', sowing_date: '2022-03-15', harvest_date: '2022-07-20', yield_dt_ha: 50 },
  { id: 'cr-f9-2223', field_id: 'f9', season: '2022/23', seasonType: 'main', crop: 'Rzepak ozimy', variety: 'DK Exstorm', cropGroup: 'oilseeds', status: 'harvested', sowing_date: '2022-08-18', harvest_date: '2023-07-08', yield_dt_ha: 40 },
  { id: 'cr-f9-2324', field_id: 'f9', season: '2023/24', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Hondia', cropGroup: 'cereals', status: 'harvested', sowing_date: '2023-10-01', harvest_date: '2024-07-18', yield_dt_ha: 66 },
  { id: 'cr-f9-2425', field_id: 'f9', season: '2024/25', seasonType: 'main', crop: 'Jeczmien jary', variety: 'Planet', cropGroup: 'cereals', status: 'harvested', sowing_date: '2025-03-18', harvest_date: '2025-07-22', yield_dt_ha: 52 },
  { id: 'cr-f9-2526', field_id: 'f9', season: '2025/26', seasonType: 'main', crop: 'Rzepak ozimy', variety: 'DK Exstorm', cropGroup: 'oilseeds', status: 'growing', sowing_date: '2025-08-20' },
  { id: 'cr-f9-2627', field_id: 'f9', season: '2026/27', seasonType: 'main', crop: 'Pszenica ozima', variety: 'Hondia', cropGroup: 'cereals', status: 'planned' },
];
