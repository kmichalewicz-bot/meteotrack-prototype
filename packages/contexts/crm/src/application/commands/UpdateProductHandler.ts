import { HttpsError } from 'firebase-functions/v2/https';
import { createCrmProductId } from '@meteotrack/shared-kernel';
import type {
  CrmProductCategory,
  PricingModel,
  CostComponentProps,
  PriceTierProps,
  SeasonAvailability,
} from '../../domain/entities/CrmProduct';
import type { CrmProductRepository } from '../../domain/ports/driven';

export interface UpdateProductCommand {
  productId: string;
  // Basic details
  name?: string;
  shortName?: string;
  description?: string;
  category?: CrmProductCategory;
  seasonalAvailability?: SeasonAvailability[];
  applicableCrops?: string[];
  sortOrder?: number;
  // Pricing
  pricingModel?: PricingModel;
  basePrice?: number;
  priceUnit?: string;
  vatRate?: number;
  tiers?: PriceTierProps[];
  // Cost operations
  addCostComponent?: CostComponentProps;
  removeCostComponentName?: string;
  // Activation
  isActive?: boolean;
}

export interface UpdateProductResult {
  success: boolean;
}

export class UpdateProductHandler {
  constructor(private readonly productRepo: CrmProductRepository) {}

  async execute(cmd: UpdateProductCommand): Promise<UpdateProductResult> {
    const product = await this.productRepo.findById(createCrmProductId(cmd.productId));
    if (!product) {
      throw new HttpsError('not-found', 'Product not found');
    }

    // Update details
    if (
      cmd.name ||
      cmd.shortName ||
      cmd.description ||
      cmd.category ||
      cmd.seasonalAvailability ||
      cmd.applicableCrops ||
      cmd.sortOrder !== undefined
    ) {
      product.updateDetails({
        name: cmd.name,
        shortName: cmd.shortName,
        description: cmd.description,
        category: cmd.category,
        seasonalAvailability: cmd.seasonalAvailability,
        applicableCrops: cmd.applicableCrops,
        sortOrder: cmd.sortOrder,
      });
    }

    // Update pricing
    if (
      cmd.pricingModel ||
      cmd.basePrice !== undefined ||
      cmd.priceUnit ||
      cmd.vatRate !== undefined ||
      cmd.tiers
    ) {
      product.updatePricing({
        pricingModel: cmd.pricingModel,
        basePrice: cmd.basePrice,
        priceUnit: cmd.priceUnit,
        vatRate: cmd.vatRate,
        tiers: cmd.tiers,
      });
    }

    // Cost component operations
    if (cmd.addCostComponent) {
      product.addCostComponent(cmd.addCostComponent);
    }
    if (cmd.removeCostComponentName) {
      product.removeCostComponent(cmd.removeCostComponentName);
    }

    // Activation toggle
    if (cmd.isActive === false) {
      product.deactivate();
    } else if (cmd.isActive === true && !product.isActive) {
      product.activate();
    }

    await this.productRepo.save(product);

    return { success: true };
  }
}
