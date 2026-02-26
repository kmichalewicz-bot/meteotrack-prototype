import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { PipelineHandlersFactory } from '../../../composition/pipeline-handlers';
import { createFunction } from '../helpers';

import type { GetPipelineRequestDto, PipelineDto } from './dtos/PipelineQueryDto';
import { validateGetPipelineInput } from './validators/pipelineQueryValidator';
import { serializePipeline } from './serializers';

export const getPipeline = createFunction(
  async (request: CallableRequest): Promise<PipelineDto> => {
    const input: GetPipelineRequestDto = validateGetPipelineInput(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new PipelineHandlersFactory(container);
        return factory.getPipelineHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          pipelineId: input.pipelineId,
        });

        return serializePipeline(result.pipeline);
      },
    );
  },
);
