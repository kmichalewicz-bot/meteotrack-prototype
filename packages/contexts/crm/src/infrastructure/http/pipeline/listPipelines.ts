import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { PipelineHandlersFactory } from '../../../composition/pipeline-handlers';
import { createFunction } from '../helpers';

import type {
  ListPipelinesRequestDto,
  ListPipelinesResponseDto,
} from './dtos/PipelineQueryDto';
import { validateListPipelinesInput } from './validators/pipelineQueryValidator';
import { serializePipeline } from './serializers';

export const listPipelines = createFunction(
  async (request: CallableRequest): Promise<ListPipelinesResponseDto> => {
    const input: ListPipelinesRequestDto = validateListPipelinesInput(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new PipelineHandlersFactory(container);
        return factory.listPipelinesHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute(input);

        return {
          pipelines: result.pipelines.map(serializePipeline),
        };
      },
    );
  },
);
