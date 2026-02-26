// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CoborVarietyRating {
  readonly varietyName: string;
  readonly cropName: string;
  readonly qualityClass?: string;
  readonly yearRecommended: number;
  readonly traits: {
    readonly yieldPotential: number; // 1-5
    readonly winterHardiness?: number;
    readonly diseaseResistance?: number;
    readonly lodgingResistance?: number;
  };
}

export interface CoborRegionalRecommendation {
  readonly voivodeship: string;
  readonly cropName: string;
  readonly varieties: ReadonlyArray<string>;
  readonly updatedYear: number;
}
