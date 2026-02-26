import type { CallableRequest } from 'firebase-functions/v2/https';
import { createCrmProductId } from '@meteotrack/shared-kernel';

import { HttpAdapter } from '../HttpAdapter';
import { DealHandlersFactory } from '../../../composition/deal-handlers';
import { createFunction } from '../helpers';

import type { UpdateDealRequestDto, UpdateDealResponseDto } from './dtos/UpdateDealDto';
import { validateUpdateDealInput } from './validators/updateDealValidator';
import type { DealLineItemProps } from '../../../domain/entities/Deal';

export const updateDeal = createFunction(
  async (request: CallableRequest): Promise<UpdateDealResponseDto> => {
    const input: UpdateDealRequestDto = validateUpdateDealInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new DealHandlersFactory(container);
        return factory.updateDealHandler();
      },
      async (handler, _data, _uid) => {
        // Convert DTO lineItems to domain lineItems (productId: string -> CrmProductId)
        const lineItems: DealLineItemProps[] | undefined = input.lineItems?.map((item) => ({
          ...item,
          productId: createCrmProductId(item.productId),
        }));

        const result = await handler.execute({
          dealId: input.dealId,
          name: input.name,
          season: input.season,
          expectedCloseDate: input.expectedCloseDate as any,
          notes: input.notes,
          tags: input.tags,
          lineItems,
        });

        return { success: result.success };
      },
    );
  },
);
