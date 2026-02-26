import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { PipelineHandlersFactory } from '../../../composition/pipeline-handlers';
import { createFunction } from '../helpers';

import type {
  CreatePipelineRequestDto,
  CreatePipelineResponseDto,
} from './dtos/CreatePipelineDto';
import { validateCreatePipelineInput } from './validators/createPipelineValidator';

export const createPipeline = createFunction(
  async (request: CallableRequest): Promise<CreatePipelineResponseDto> => {
    const input: CreatePipelineRequestDto = validateCreatePipelineInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new PipelineHandlersFactory(container);
        return factory.createPipelineHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          name: input.name,
          description: input.description,
          isDefault: input.isDefault,
          stages: input.stages,
        });

        return { pipelineId: result.pipelineId as string };
      },
    );
  },
);
