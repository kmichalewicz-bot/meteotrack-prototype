/**
 * Shared types for Product DTOs
 */

export interface CostComponentDto {
  readonly type: 'lab' | 'logistics' | 'sampling' | 'processing' | 'partner' | 'other';
  readonly name: string;
  readonly costPerUnit: number;
  readonly unit: string;
  readonly externalPartnerId: string | null;
  readonly notes: string | null;
}

export interface PriceTierDto {
  readonly minHa: number;
  readonly maxHa: number;
  readonly pricePerHa: number;
}

export type SeasonAvailabilityDto =
  | 'spring'
  | 'summer'
  | 'autumn'
  | 'winter'
  | 'all_year';

export type ProductCategoryDto =
  | 'soil_analysis'
  | 'precision_service'
  | 'pathogen_analysis'
  | 'consulting'
  | 'logistics'
  | 'soil_supplement'
  | 'equipment'
  | 'bundle'
  | 'subscription';

export type ProductServiceTypeDto =
  | 'proby_glebowe'
  | 'proby_sadownicze'
  | 'proby_ogrodnicze'
  | 'pobor_prob'
  | 'integracja_jd'
  | 'skanowanie'
  | 'mapy_vra'
  | 'ndvi'
  | 'patogen'
  | 'doradztwo'
  | 'dojazd'
  | 'doplata_badanie'
  | 'inne';

export type PricingModelDto =
  | 'per_hectare'
  | 'flat'
  | 'per_unit'
  | 'tiered'
  | 'subscription';
