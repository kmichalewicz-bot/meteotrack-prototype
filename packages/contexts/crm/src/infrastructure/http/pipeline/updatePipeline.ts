import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { PipelineHandlersFactory } from '../../../composition/pipeline-handlers';
import { createFunction } from '../helpers';

import type {
  UpdatePipelineRequestDto,
  UpdatePipelineResponseDto,
} from './dtos/UpdatePipelineDto';
import { validateUpdatePipelineInput } from './validators/updatePipelineValidator';

export const updatePipeline = createFunction(
  async (request: CallableRequest): Promise<UpdatePipelineResponseDto> => {
    const input: UpdatePipelineRequestDto = validateUpdatePipelineInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new PipelineHandlersFactory(container);
        return factory.updatePipelineHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          pipelineId: input.pipelineId,
          name: input.name,
          description: input.description,
          stages: input.stages,
          addStage: input.addStage,
          removeStageId: input.removeStageId,
          reorderStageIds: input.reorderStageIds,
          setDefault: input.setDefault,
        });

        return { success: result.success };
      },
    );
  },
);
