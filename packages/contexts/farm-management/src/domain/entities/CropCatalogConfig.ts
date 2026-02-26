// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type CropGroup =
  | 'cereals'
  | 'oilseeds'
  | 'root_crops'
  | 'legumes'
  | 'grasses'
  | 'other';

export interface CropVarietyConfig {
  readonly id: string;
  readonly name: string;
  readonly breeder?: string;
  readonly yearRegistered?: number;
  readonly isActive: boolean;
}

export interface CropTypeConfig {
  readonly id: string;
  readonly name: string;
  readonly nameKey: string; // i18n key: 'crop.pszenica_ozima'
  readonly group: CropGroup;
  readonly isWinter: boolean;
  readonly sowingMonthStart: number;
  readonly sowingMonthEnd: number;
  readonly harvestMonthStart: number;
  readonly harvestMonthEnd: number;
  readonly isActive: boolean;
  readonly sortOrder: number;
  readonly varieties: ReadonlyArray<CropVarietyConfig>;
}
