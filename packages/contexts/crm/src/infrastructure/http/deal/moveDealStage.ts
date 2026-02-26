import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { DealHandlersFactory } from '../../../composition/deal-handlers';
import { createFunction } from '../helpers';

import type {
  MoveDealStageRequestDto,
  MoveDealStageResponseDto,
} from './dtos/MoveDealStageDto';
import { validateMoveDealStageInput } from './validators/moveDealStageValidator';

export const moveDealStage = createFunction(
  async (request: CallableRequest): Promise<MoveDealStageResponseDto> => {
    const input: MoveDealStageRequestDto = validateMoveDealStageInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new DealHandlersFactory(container);
        return factory.moveDealStageHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          dealId: input.dealId,
          newStageId: input.newStageId,
        });

        return {
          success: result.success,
          newStatus: result.newStatus,
        };
      },
    );
  },
);
