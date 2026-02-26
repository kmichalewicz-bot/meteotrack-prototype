import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { DealHandlersFactory } from '../../../composition/deal-handlers';
import { createFunction } from '../helpers';

import type { GetDealRequestDto, DealDto } from './dtos/DealQueryDto';
import { validateGetDealInput } from './validators/dealQueryValidator';
import { serializeDeal } from './serializers';

export const getDeal = createFunction(
  async (request: CallableRequest): Promise<DealDto> => {
    const input: GetDealRequestDto = validateGetDealInput(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new DealHandlersFactory(container);
        return factory.getDealHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          dealId: input.dealId,
        });

        return serializeDeal(result);
      },
    );
  },
);
