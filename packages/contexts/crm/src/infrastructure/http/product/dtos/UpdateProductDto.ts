import type {
  CostComponentDto,
  PriceTierDto,
  SeasonAvailabilityDto,
  ProductCategoryDto,
  PricingModelDto,
} from './ProductSharedTypes';

export interface UpdateProductRequestDto {
  productId: string;
  // Basic details
  name?: string;
  shortName?: string;
  description?: string;
  category?: ProductCategoryDto;
  seasonalAvailability?: SeasonAvailabilityDto[];
  applicableCrops?: string[];
  sortOrder?: number;
  // Pricing
  pricingModel?: PricingModelDto;
  basePrice?: number;
  priceUnit?: string;
  vatRate?: number;
  tiers?: PriceTierDto[];
  // Cost operations
  addCostComponent?: CostComponentDto;
  removeCostComponentName?: string;
  // Activation
  isActive?: boolean;
}

export interface UpdateProductResponseDto {
  success: boolean;
}
