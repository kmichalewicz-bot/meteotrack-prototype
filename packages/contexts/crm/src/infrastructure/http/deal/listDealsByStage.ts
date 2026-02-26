import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { DealHandlersFactory } from '../../../composition/deal-handlers';
import { createFunction } from '../helpers';

import type {
  ListDealsByStageRequestDto,
  ListDealsByStageResponseDto,
} from './dtos/DealQueryDto';
import { validateListDealsByStageInput } from './validators/dealQueryValidator';
import { serializeDeal } from './serializers';

export const listDealsByStage = createFunction(
  async (request: CallableRequest): Promise<ListDealsByStageResponseDto> => {
    const input: ListDealsByStageRequestDto = validateListDealsByStageInput(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new DealHandlersFactory(container);
        return factory.listDealsByStageHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          pipelineId: input.pipelineId,
        });

        return {
          pipelineId: result.pipelineId,
          stages: result.stages.map((stage) => ({
            stageId: stage.stageId,
            stageName: stage.stageName,
            color: stage.color,
            probability: stage.probability,
            rottingDays: stage.rottingDays,
            type: stage.type,
            deals: stage.deals.map(serializeDeal),
            totalValue: stage.totalValue,
          })),
        };
      },
    );
  },
);
