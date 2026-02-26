import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { DealHandlersFactory } from '../../../composition/deal-handlers';
import { createFunction } from '../helpers';

import type { ListDealsRequestDto, ListDealsResponseDto } from './dtos/DealQueryDto';
import { validateListDealsInput } from './validators/dealQueryValidator';
import { serializeDeal } from './serializers';

export const listDeals = createFunction(
  async (request: CallableRequest): Promise<ListDealsResponseDto> => {
    const input: ListDealsRequestDto = validateListDealsInput(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new DealHandlersFactory(container);
        return factory.listDealsHandler();
      },
      async (handler, _data, uid) => {
        const result = await handler.execute({
          ownerId: input.ownerId,
          companyId: input.companyId,
          status: input.status,
          currentUserId: uid,
        });

        return {
          deals: result.deals.map(serializeDeal),
        };
      },
    );
  },
);
