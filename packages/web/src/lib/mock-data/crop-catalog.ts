import type { CropCatalogEntry } from './types';

export const CROP_CATALOG: CropCatalogEntry[] = [
  { name: 'Pszenica ozima', group: 'cereals', isWinter: true, sowingMonth: 9, harvestMonth: 7 },
  { name: 'Pszenica jara', group: 'cereals', isWinter: false, sowingMonth: 3, harvestMonth: 8 },
  { name: 'Jeczmien ozimy', group: 'cereals', isWinter: true, sowingMonth: 9, harvestMonth: 6 },
  { name: 'Jeczmien jary', group: 'cereals', isWinter: false, sowingMonth: 3, harvestMonth: 7 },
  { name: 'Rzepak ozimy', group: 'oilseeds', isWinter: true, sowingMonth: 8, harvestMonth: 7 },
  { name: 'Kukurydza', group: 'cereals', isWinter: false, sowingMonth: 4, harvestMonth: 10 },
  { name: 'Burak cukrowy', group: 'root_crops', isWinter: false, sowingMonth: 3, harvestMonth: 10 },
  { name: 'Ziemniak', group: 'root_crops', isWinter: false, sowingMonth: 4, harvestMonth: 9 },
  { name: 'Groch', group: 'legumes', isWinter: false, sowingMonth: 3, harvestMonth: 7 },
  { name: 'Bobik', group: 'legumes', isWinter: false, sowingMonth: 3, harvestMonth: 8 },
  { name: 'Lucerna', group: 'legumes', isWinter: false, sowingMonth: 4, harvestMonth: 9 },
  { name: 'Zyto ozime', group: 'cereals', isWinter: true, sowingMonth: 9, harvestMonth: 7 },
  { name: 'Owies', group: 'cereals', isWinter: false, sowingMonth: 3, harvestMonth: 8 },
  { name: 'Trawa (TUZ)', group: 'grasses', isWinter: false, sowingMonth: 4, harvestMonth: 10 },
  { name: 'Facelia', group: 'other', isWinter: false, sowingMonth: 8, harvestMonth: 10 },
  { name: 'Gorczyca', group: 'other', isWinter: false, sowingMonth: 8, harvestMonth: 10 },
  { name: 'Pszenica orkiszowa', group: 'cereals', isWinter: true, sowingMonth: 10, harvestMonth: 7 },
];
