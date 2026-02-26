import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { ProductHandlersFactory } from '../../../composition/product-handlers';
import { createFunction } from '../helpers';

import type {
  UpdateProductRequestDto,
  UpdateProductResponseDto,
} from './dtos/UpdateProductDto';
import { validateUpdateProductInput } from './validators/updateProductValidator';

export const updateProduct = createFunction(
  async (request: CallableRequest): Promise<UpdateProductResponseDto> => {
    const input: UpdateProductRequestDto = validateUpdateProductInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new ProductHandlersFactory(container);
        return factory.updateProductHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          productId: input.productId,
          name: input.name,
          shortName: input.shortName,
          description: input.description,
          category: input.category as any,
          seasonalAvailability: input.seasonalAvailability as any,
          applicableCrops: input.applicableCrops,
          sortOrder: input.sortOrder,
          pricingModel: input.pricingModel as any,
          basePrice: input.basePrice,
          priceUnit: input.priceUnit,
          vatRate: input.vatRate,
          tiers: input.tiers,
          addCostComponent: input.addCostComponent as any,
          removeCostComponentName: input.removeCostComponentName,
          isActive: input.isActive,
        });

        return { success: result.success };
      },
    );
  },
);
