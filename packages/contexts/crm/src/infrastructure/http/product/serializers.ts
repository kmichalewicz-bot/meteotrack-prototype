import type { CrmProduct } from '../../../domain/entities/CrmProduct';
import type { ProductDto } from './dtos/ProductQueryDto';

export function serializeProduct(product: CrmProduct): ProductDto {
  return {
    id: product.id as string,
    name: product.name,
    shortName: product.shortName,
    description: product.description,
    category: product.category,
    pricingModel: product.pricingModel,
    basePrice: product.basePrice,
    priceUnit: product.priceUnit,
    currency: product.currency,
    vatRate: product.vatRate,
    costComponents: product.costComponents,
    totalCostPerUnit: product.totalCostPerUnit,
    marginPercent: product.marginPercent,
    tiers: product.tiers,
    seasonalAvailability: product.seasonalAvailability,
    applicableCrops: product.applicableCrops,
    isActive: product.isActive,
    sortOrder: product.sortOrder,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}
