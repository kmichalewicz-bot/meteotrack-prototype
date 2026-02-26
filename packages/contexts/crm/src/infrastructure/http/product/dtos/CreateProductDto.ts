import type {
  CostComponentDto,
  PriceTierDto,
  SeasonAvailabilityDto,
  ProductCategoryDto,
  PricingModelDto,
} from './ProductSharedTypes';

export interface CreateProductRequestDto {
  name: string;
  shortName: string;
  description: string;
  category: ProductCategoryDto;
  pricingModel: PricingModelDto;
  basePrice: number;
  priceUnit: string;
  vatRate: number;
  costComponents?: CostComponentDto[];
  tiers?: PriceTierDto[];
  seasonalAvailability?: SeasonAvailabilityDto[];
  applicableCrops?: string[];
  sortOrder?: number;
}

export interface CreateProductResponseDto {
  productId: string;
}
