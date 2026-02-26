import { createCrmProductId } from '@meteotrack/shared-kernel';
import type { CrmProductId } from '@meteotrack/shared-kernel';
import { CrmProduct } from '../../domain/entities/CrmProduct';
import type {
  CrmProductCategory,
  PricingModel,
  CostComponentProps,
  PriceTierProps,
  SeasonAvailability,
} from '../../domain/entities/CrmProduct';
import type { CrmProductRepository } from '../../domain/ports/driven';

export interface CreateProductCommand {
  name: string;
  shortName: string;
  description: string;
  category: CrmProductCategory;
  pricingModel: PricingModel;
  basePrice: number;
  priceUnit: string;
  vatRate: number;
  costComponents?: CostComponentProps[];
  tiers?: PriceTierProps[];
  seasonalAvailability?: SeasonAvailability[];
  applicableCrops?: string[];
  sortOrder?: number;
}

export interface CreateProductResult {
  productId: CrmProductId;
}

export class CreateProductHandler {
  constructor(private readonly productRepo: CrmProductRepository) {}

  async execute(cmd: CreateProductCommand): Promise<CreateProductResult> {
    const productId = createCrmProductId(crypto.randomUUID());

    const product = CrmProduct.create({
      id: productId,
      name: cmd.name,
      shortName: cmd.shortName,
      description: cmd.description,
      category: cmd.category,
      pricingModel: cmd.pricingModel,
      basePrice: cmd.basePrice,
      priceUnit: cmd.priceUnit,
      vatRate: cmd.vatRate,
      costComponents: cmd.costComponents,
      tiers: cmd.tiers,
      seasonalAvailability: cmd.seasonalAvailability,
      applicableCrops: cmd.applicableCrops,
      sortOrder: cmd.sortOrder,
    });

    await this.productRepo.save(product);

    return { productId };
  }
}
