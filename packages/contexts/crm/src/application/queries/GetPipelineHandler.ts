import { HttpsError } from 'firebase-functions/v2/https';
import { createPipelineId } from '@meteotrack/shared-kernel';
import type { Pipeline } from '../../domain/entities/Pipeline';
import type { PipelineRepository } from '../../domain/ports/driven';

export interface GetPipelineQuery {
  pipelineId: string;
}

export interface GetPipelineResult {
  pipeline: Pipeline;
}

export class GetPipelineHandler {
  constructor(private readonly pipelineRepo: PipelineRepository) {}

  async execute(query: GetPipelineQuery): Promise<GetPipelineResult> {
    const pipeline = await this.pipelineRepo.findById(createPipelineId(query.pipelineId));
    if (!pipeline) {
      throw new HttpsError('not-found', 'Pipeline not found');
    }

    return { pipeline };
  }
}
