import type { Pipeline } from '../../domain/entities/Pipeline';
import type { PipelineRepository } from '../../domain/ports/driven';

export interface ListPipelinesQuery {
  // Empty for now - listAll() has no filters
}

export interface ListPipelinesResult {
  pipelines: ReadonlyArray<Pipeline>;
}

export class ListPipelinesHandler {
  constructor(private readonly pipelineRepo: PipelineRepository) {}

  async execute(_query: ListPipelinesQuery): Promise<ListPipelinesResult> {
    const pipelines = await this.pipelineRepo.listAll();

    return { pipelines };
  }
}
