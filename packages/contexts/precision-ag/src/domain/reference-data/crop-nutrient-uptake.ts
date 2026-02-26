export type CropId = string;

export interface CropUptake {
  readonly id: CropId;
  readonly name: string;
  readonly nameEn: string;
  readonly isLeafy: boolean;
  readonly mainProduct: { readonly P2O5: number; readonly K2O: number; readonly MgO: number };
  readonly byProduct: { readonly P2O5: number; readonly K2O: number; readonly MgO: number };
  readonly total: { readonly P2O5: number; readonly K2O: number; readonly MgO: number };
}

export const CROP_NUTRIENT_UPTAKE: ReadonlyArray<CropUptake> = [
  {
    id: 'pszenica_ozima', name: 'Pszenica ozima', nameEn: 'Winter wheat', isLeafy: false,
    mainProduct: { P2O5: 8.0, K2O: 5.5, MgO: 2.0 },
    byProduct: { P2O5: 2.8, K2O: 13.0, MgO: 1.5 },
    total: { P2O5: 10.8, K2O: 18.5, MgO: 3.5 },
  },
  {
    id: 'pszenica_jara', name: 'Pszenica jara', nameEn: 'Spring wheat', isLeafy: false,
    mainProduct: { P2O5: 8.0, K2O: 5.5, MgO: 2.0 },
    byProduct: { P2O5: 2.5, K2O: 11.0, MgO: 1.3 },
    total: { P2O5: 10.5, K2O: 16.5, MgO: 3.3 },
  },
  {
    id: 'jeczmien_ozimy', name: 'Jęczmień ozimy', nameEn: 'Winter barley', isLeafy: false,
    mainProduct: { P2O5: 8.0, K2O: 5.5, MgO: 2.0 },
    byProduct: { P2O5: 2.5, K2O: 15.0, MgO: 1.5 },
    total: { P2O5: 10.5, K2O: 20.5, MgO: 3.5 },
  },
  {
    id: 'jeczmien_jary', name: 'Jęczmień jary', nameEn: 'Spring barley', isLeafy: false,
    mainProduct: { P2O5: 8.0, K2O: 5.5, MgO: 2.0 },
    byProduct: { P2O5: 2.3, K2O: 13.0, MgO: 1.3 },
    total: { P2O5: 10.3, K2O: 18.5, MgO: 3.3 },
  },
  {
    id: 'rzepak_ozimy', name: 'Rzepak ozimy', nameEn: 'Winter rapeseed', isLeafy: false,
    mainProduct: { P2O5: 16.0, K2O: 10.0, MgO: 5.0 },
    byProduct: { P2O5: 7.5, K2O: 30.0, MgO: 3.5 },
    total: { P2O5: 23.5, K2O: 40.0, MgO: 8.5 },
  },
  {
    id: 'kukurydza_ziarno', name: 'Kukurydza na ziarno', nameEn: 'Grain maize', isLeafy: false,
    mainProduct: { P2O5: 6.8, K2O: 4.5, MgO: 2.5 },
    byProduct: { P2O5: 4.5, K2O: 18.0, MgO: 4.0 },
    total: { P2O5: 11.3, K2O: 22.5, MgO: 6.5 },
  },
  {
    id: 'kukurydza_kiszonka', name: 'Kukurydza na kiszonkę', nameEn: 'Silage maize', isLeafy: true,
    mainProduct: { P2O5: 1.5, K2O: 4.5, MgO: 1.0 },
    byProduct: { P2O5: 0, K2O: 0, MgO: 0 },
    total: { P2O5: 1.5, K2O: 4.5, MgO: 1.0 },
  },
  {
    id: 'zyto', name: 'Żyto', nameEn: 'Rye', isLeafy: false,
    mainProduct: { P2O5: 8.0, K2O: 5.5, MgO: 2.0 },
    byProduct: { P2O5: 2.5, K2O: 14.0, MgO: 1.3 },
    total: { P2O5: 10.5, K2O: 19.5, MgO: 3.3 },
  },
  {
    id: 'owies', name: 'Owies', nameEn: 'Oats', isLeafy: false,
    mainProduct: { P2O5: 8.0, K2O: 5.5, MgO: 2.0 },
    byProduct: { P2O5: 2.5, K2O: 18.0, MgO: 1.5 },
    total: { P2O5: 10.5, K2O: 23.5, MgO: 3.5 },
  },
  {
    id: 'pszenzyto', name: 'Pszenżyto', nameEn: 'Triticale', isLeafy: false,
    mainProduct: { P2O5: 8.0, K2O: 5.5, MgO: 2.0 },
    byProduct: { P2O5: 2.5, K2O: 14.0, MgO: 1.3 },
    total: { P2O5: 10.5, K2O: 19.5, MgO: 3.3 },
  },
  {
    id: 'burak_cukrowy', name: 'Burak cukrowy', nameEn: 'Sugar beet', isLeafy: true,
    mainProduct: { P2O5: 1.5, K2O: 5.5, MgO: 1.5 },
    byProduct: { P2O5: 1.0, K2O: 4.0, MgO: 1.5 },
    total: { P2O5: 2.5, K2O: 9.5, MgO: 3.0 },
  },
  {
    id: 'ziemniak', name: 'Ziemniak', nameEn: 'Potato', isLeafy: true,
    mainProduct: { P2O5: 1.4, K2O: 6.0, MgO: 0.6 },
    byProduct: { P2O5: 0.4, K2O: 2.0, MgO: 0.4 },
    total: { P2O5: 1.8, K2O: 8.0, MgO: 1.0 },
  },
  {
    id: 'groch', name: 'Groch', nameEn: 'Pea', isLeafy: false,
    mainProduct: { P2O5: 10.0, K2O: 12.0, MgO: 3.0 },
    byProduct: { P2O5: 4.0, K2O: 15.0, MgO: 2.0 },
    total: { P2O5: 14.0, K2O: 27.0, MgO: 5.0 },
  },
  {
    id: 'bobik', name: 'Bobik', nameEn: 'Faba bean', isLeafy: false,
    mainProduct: { P2O5: 12.0, K2O: 13.0, MgO: 4.0 },
    byProduct: { P2O5: 3.5, K2O: 22.0, MgO: 3.0 },
    total: { P2O5: 15.5, K2O: 35.0, MgO: 7.0 },
  },
  {
    id: 'soja', name: 'Soja', nameEn: 'Soybean', isLeafy: false,
    mainProduct: { P2O5: 14.0, K2O: 15.0, MgO: 5.0 },
    byProduct: { P2O5: 3.0, K2O: 12.0, MgO: 3.0 },
    total: { P2O5: 17.0, K2O: 27.0, MgO: 8.0 },
  },
  {
    id: 'slonecznik', name: 'Słonecznik', nameEn: 'Sunflower', isLeafy: false,
    mainProduct: { P2O5: 14.0, K2O: 10.0, MgO: 7.0 },
    byProduct: { P2O5: 5.0, K2O: 40.0, MgO: 5.0 },
    total: { P2O5: 19.0, K2O: 50.0, MgO: 12.0 },
  },
  {
    id: 'len', name: 'Len', nameEn: 'Flax', isLeafy: false,
    mainProduct: { P2O5: 14.0, K2O: 10.0, MgO: 6.0 },
    byProduct: { P2O5: 4.0, K2O: 14.0, MgO: 3.0 },
    total: { P2O5: 18.0, K2O: 24.0, MgO: 9.0 },
  },
  {
    id: 'lucerna', name: 'Lucerna', nameEn: 'Alfalfa', isLeafy: true,
    mainProduct: { P2O5: 5.5, K2O: 25.0, MgO: 3.0 },
    byProduct: { P2O5: 0, K2O: 0, MgO: 0 },
    total: { P2O5: 5.5, K2O: 25.0, MgO: 3.0 },
  },
  {
    id: 'trawa_na_siano', name: 'Trawa na siano', nameEn: 'Grass for hay', isLeafy: true,
    mainProduct: { P2O5: 3.0, K2O: 20.0, MgO: 2.5 },
    byProduct: { P2O5: 0, K2O: 0, MgO: 0 },
    total: { P2O5: 3.0, K2O: 20.0, MgO: 2.5 },
  },
  {
    id: 'gorczyca', name: 'Gorczyca', nameEn: 'Mustard', isLeafy: false,
    mainProduct: { P2O5: 16.0, K2O: 10.0, MgO: 5.0 },
    byProduct: { P2O5: 6.0, K2O: 25.0, MgO: 3.0 },
    total: { P2O5: 22.0, K2O: 35.0, MgO: 8.0 },
  },
] as const;

export function getCropById(id: CropId): CropUptake | undefined {
  return CROP_NUTRIENT_UPTAKE.find(c => c.id === id);
}

export function getAvailableCrops(): ReadonlyArray<{ id: string; name: string; isLeafy: boolean }> {
  return CROP_NUTRIENT_UPTAKE.map(c => ({ id: c.id, name: c.name, isLeafy: c.isLeafy }));
}
