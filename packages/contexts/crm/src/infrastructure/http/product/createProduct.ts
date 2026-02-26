import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { ProductHandlersFactory } from '../../../composition/product-handlers';
import { createFunction } from '../helpers';

import type {
  CreateProductRequestDto,
  CreateProductResponseDto,
} from './dtos/CreateProductDto';
import { validateCreateProductInput } from './validators/createProductValidator';

export const createProduct = createFunction(
  async (request: CallableRequest): Promise<CreateProductResponseDto> => {
    const input: CreateProductRequestDto = validateCreateProductInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new ProductHandlersFactory(container);
        return factory.createProductHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          name: input.name,
          shortName: input.shortName,
          description: input.description,
          category: input.category as any,
          pricingModel: input.pricingModel as any,
          basePrice: input.basePrice,
          priceUnit: input.priceUnit,
          vatRate: input.vatRate,
          costComponents: input.costComponents as any,
          tiers: input.tiers,
          seasonalAvailability: input.seasonalAvailability as any,
          applicableCrops: input.applicableCrops,
          sortOrder: input.sortOrder,
        });

        return { productId: result.productId as string };
      },
    );
  },
);
