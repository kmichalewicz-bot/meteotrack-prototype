import type {
  CostComponentDto,
  PriceTierDto,
  SeasonAvailabilityDto,
  ProductCategoryDto,
  PricingModelDto,
} from './ProductSharedTypes';

// Request DTOs
export interface ListProductsRequestDto {
  // Empty for now - listActive() has no filters
}

// Response DTOs
export interface ProductDto {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly description: string;
  readonly category: ProductCategoryDto;
  readonly pricingModel: PricingModelDto;
  readonly basePrice: number;
  readonly priceUnit: string;
  readonly currency: 'PLN';
  readonly vatRate: number;
  readonly costComponents: CostComponentDto[];
  readonly totalCostPerUnit: number | null;
  readonly marginPercent: number | null;
  readonly tiers: PriceTierDto[];
  readonly seasonalAvailability: SeasonAvailabilityDto[];
  readonly applicableCrops: string[];
  readonly isActive: boolean;
  readonly sortOrder: number;
  readonly createdAt: any;
  readonly updatedAt: any;
}

export interface ListProductsResponseDto {
  products: ProductDto[];
}
