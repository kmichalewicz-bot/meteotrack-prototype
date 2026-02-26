import type { Pipeline } from '../../../domain/entities/Pipeline';
import type { PipelineDto } from './dtos/PipelineQueryDto';

export function serializePipeline(pipeline: Pipeline): PipelineDto {
  return {
    id: pipeline.id as string,
    name: pipeline.name,
    description: pipeline.description,
    isDefault: pipeline.isDefault,
    stages: pipeline.stages,
    isActive: pipeline.isActive,
    createdAt: pipeline.createdAt,
    updatedAt: pipeline.updatedAt,
  };
}
