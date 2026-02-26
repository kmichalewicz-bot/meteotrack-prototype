import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { ProductHandlersFactory } from '../../../composition/product-handlers';
import { createFunction } from '../helpers';

import type {
  ListProductsRequestDto,
  ListProductsResponseDto,
} from './dtos/ProductQueryDto';
import { validateListProductsInput } from './validators/productQueryValidator';
import { serializeProduct } from './serializers';

export const listProducts = createFunction(
  async (request: CallableRequest): Promise<ListProductsResponseDto> => {
    const input: ListProductsRequestDto = validateListProductsInput(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new ProductHandlersFactory(container);
        return factory.listProductsHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute(input);

        return {
          products: result.products.map(serializeProduct),
        };
      },
    );
  },
);
