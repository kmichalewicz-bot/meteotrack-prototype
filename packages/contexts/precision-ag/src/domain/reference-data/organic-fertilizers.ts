export interface OrganicFertilizerSpec {
  readonly id: string;
  readonly name: string;
  readonly unit: string;
  readonly N: number;
  readonly P2O5: number;
  readonly K2O: number;
  readonly MgO: number;
  readonly CaO: number;
  readonly utilizationYear1: {
    readonly N: number;
    readonly P2O5: number;
    readonly K2O: number;
    readonly MgO: number;
  };
}

export const ORGANIC_FERTILIZERS: ReadonlyArray<OrganicFertilizerSpec> = [
  {
    id: 'obornik_bydlecy', name: 'Obornik bydlęcy', unit: 't',
    N: 5.0, P2O5: 3.0, K2O: 6.0, MgO: 1.5, CaO: 4.0,
    utilizationYear1: { N: 0.25, P2O5: 0.30, K2O: 0.60, MgO: 0.40 },
  },
  {
    id: 'obornik_swinki', name: 'Obornik świński', unit: 't',
    N: 6.0, P2O5: 4.5, K2O: 4.5, MgO: 1.0, CaO: 3.0,
    utilizationYear1: { N: 0.30, P2O5: 0.35, K2O: 0.65, MgO: 0.40 },
  },
  {
    id: 'gnojowica_bydleca', name: 'Gnojowica bydlęca', unit: 'm³',
    N: 2.5, P2O5: 1.0, K2O: 4.0, MgO: 0.5, CaO: 1.5,
    utilizationYear1: { N: 0.40, P2O5: 0.50, K2O: 0.80, MgO: 0.50 },
  },
  {
    id: 'gnojowica_swinska', name: 'Gnojowica świńska', unit: 'm³',
    N: 4.0, P2O5: 2.5, K2O: 2.0, MgO: 0.5, CaO: 1.0,
    utilizationYear1: { N: 0.50, P2O5: 0.55, K2O: 0.85, MgO: 0.50 },
  },
  {
    id: 'pomiot_kurzy', name: 'Pomiot kurzy', unit: 't',
    N: 15.0, P2O5: 15.0, K2O: 8.0, MgO: 3.0, CaO: 10.0,
    utilizationYear1: { N: 0.50, P2O5: 0.45, K2O: 0.70, MgO: 0.50 },
  },
  {
    id: 'kompost', name: 'Kompost', unit: 't',
    N: 8.0, P2O5: 4.0, K2O: 5.0, MgO: 2.0, CaO: 6.0,
    utilizationYear1: { N: 0.10, P2O5: 0.20, K2O: 0.40, MgO: 0.30 },
  },
  {
    id: 'sloma_pszeniczna', name: 'Słoma pszeniczna (przyoranie)', unit: 't',
    N: 5.0, P2O5: 2.0, K2O: 10.0, MgO: 1.0, CaO: 3.0,
    utilizationYear1: { N: 0.15, P2O5: 0.30, K2O: 0.70, MgO: 0.30 },
  },
] as const;

export function getOrganicFertilizerById(id: string): OrganicFertilizerSpec | undefined {
  return ORGANIC_FERTILIZERS.find(f => f.id === id);
}
