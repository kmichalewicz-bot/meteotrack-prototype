import type { CallableRequest } from 'firebase-functions/v2/https';
import { createUserId, createCrmProductId } from '@meteotrack/shared-kernel';

import { HttpAdapter } from '../HttpAdapter';
import { DealHandlersFactory } from '../../../composition/deal-handlers';
import { createFunction } from '../helpers';

import type { CreateDealRequestDto, CreateDealResponseDto } from './dtos/CreateDealDto';
import { validateCreateDealInput } from './validators/createDealValidator';
import type { DealLineItemProps } from '../../../domain/entities/Deal';

export const createDeal = createFunction(
  async (request: CallableRequest): Promise<CreateDealResponseDto> => {
    const input: CreateDealRequestDto = validateCreateDealInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new DealHandlersFactory(container);
        return factory.createDealHandler();
      },
      async (handler, _data, uid) => {
        // Convert DTO lineItems to domain lineItems (productId: string -> CrmProductId)
        const lineItems: DealLineItemProps[] | undefined = input.lineItems?.map((item) => ({
          ...item,
          productId: createCrmProductId(item.productId),
        }));

        const result = await handler.execute({
          name: input.name,
          companyId: input.companyId,
          contactId: input.contactId,
          pipelineId: input.pipelineId,
          stageId: input.stageId,
          season: input.season,
          expectedCloseDate: input.expectedCloseDate as any,
          lineItems,
          ownerId: createUserId(uid),
          notes: input.notes,
          tags: input.tags,
        });

        return { dealId: result.dealId as string };
      },
    );
  },
);
