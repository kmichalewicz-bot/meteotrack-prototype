import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';
import { createCrmProductId } from '@meteotrack/shared-kernel';
import { CrmProduct } from '../../domain/entities/CrmProduct';
import type {
  CrmProductCategory,
  PricingModel,
  CostComponentProps,
  PriceTierProps,
  SeasonAvailability,
} from '../../domain/entities/CrmProduct';
import { FirestoreCrmProductRepository } from '../persistence/FirestoreCrmProductRepository';
import { requireStaffPermission, getDb, mapCrmError } from './helpers';

// ---------------------------------------------------------------------------
// Serialization helper
// ---------------------------------------------------------------------------

function serializeProduct(p: CrmProduct) {
  return {
    id: p.id as string,
    name: p.name,
    shortName: p.shortName,
    description: p.description,
    category: p.category,
    pricingModel: p.pricingModel,
    basePrice: p.basePrice,
    priceUnit: p.priceUnit,
    currency: p.currency,
    vatRate: p.vatRate,
    costComponents: p.costComponents,
    totalCostPerUnit: p.totalCostPerUnit,
    marginPercent: p.marginPercent,
    tiers: p.tiers,
    seasonalAvailability: p.seasonalAvailability,
    applicableCrops: p.applicableCrops,
    isActive: p.isActive,
    sortOrder: p.sortOrder,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

// ---------------------------------------------------------------------------
// crmCreateProduct
// ---------------------------------------------------------------------------

export const crmCreateProduct = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.product.write');
      const db = getDb();

      const data = request.data as {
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
      };

      const productId = createCrmProductId(crypto.randomUUID());

      const product = CrmProduct.create({
        id: productId,
        name: data.name,
        shortName: data.shortName,
        description: data.description,
        category: data.category,
        pricingModel: data.pricingModel,
        basePrice: data.basePrice,
        priceUnit: data.priceUnit,
        vatRate: data.vatRate,
        costComponents: data.costComponents,
        tiers: data.tiers,
        seasonalAvailability: data.seasonalAvailability,
        applicableCrops: data.applicableCrops,
        sortOrder: data.sortOrder,
      });

      const repo = new FirestoreCrmProductRepository(db);
      await repo.save(product);

      return { productId: productId as string };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmUpdateProduct
// ---------------------------------------------------------------------------

export const crmUpdateProduct = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.product.write');
      const db = getDb();

      const data = request.data as {
        productId: string;
        name?: string;
        shortName?: string;
        description?: string;
        category?: CrmProductCategory;
        pricingModel?: PricingModel;
        basePrice?: number;
        priceUnit?: string;
        vatRate?: number;
        tiers?: PriceTierProps[];
        seasonalAvailability?: SeasonAvailability[];
        applicableCrops?: string[];
        sortOrder?: number;
        addCostComponent?: CostComponentProps;
        removeCostComponentName?: string;
        isActive?: boolean;
      };

      const repo = new FirestoreCrmProductRepository(db);
      const product = await repo.findById(createCrmProductId(data.productId));
      if (!product) {
        throw new HttpsError('not-found', 'Product not found');
      }

      // Update details
      if (data.name || data.shortName || data.description || data.category || data.seasonalAvailability || data.applicableCrops || data.sortOrder !== undefined) {
        product.updateDetails({
          name: data.name,
          shortName: data.shortName,
          description: data.description,
          category: data.category,
          seasonalAvailability: data.seasonalAvailability,
          applicableCrops: data.applicableCrops,
          sortOrder: data.sortOrder,
        });
      }

      // Update pricing
      if (data.pricingModel || data.basePrice !== undefined || data.priceUnit || data.vatRate !== undefined || data.tiers) {
        product.updatePricing({
          pricingModel: data.pricingModel,
          basePrice: data.basePrice,
          priceUnit: data.priceUnit,
          vatRate: data.vatRate,
          tiers: data.tiers,
        });
      }

      // Cost component operations
      if (data.addCostComponent) {
        product.addCostComponent(data.addCostComponent);
      }
      if (data.removeCostComponentName) {
        product.removeCostComponent(data.removeCostComponentName);
      }

      // Activation toggle
      if (data.isActive === false) {
        product.deactivate();
      } else if (data.isActive === true && !product.isActive) {
        product.activate();
      }

      await repo.save(product);

      return { success: true };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmListProducts
// ---------------------------------------------------------------------------

export const crmListProducts = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.product.read');
      const db = getDb();

      const repo = new FirestoreCrmProductRepository(db);
      const products = await repo.listActive();

      return {
        products: products.map(serializeProduct),
      };
    } catch (err) {
      mapCrmError(err);
    }
  },
);
