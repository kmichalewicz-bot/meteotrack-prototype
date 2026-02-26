import type { PipelineStageDto } from './PipelineStageDto';

// Request DTOs
export interface GetPipelineRequestDto {
  pipelineId: string;
}

export interface ListPipelinesRequestDto {
  // Empty for now - listAll() has no filters
}

// Response DTOs
export interface PipelineDto {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly isDefault: boolean;
  readonly stages: PipelineStageDto[];
  readonly isActive: boolean;
  readonly createdAt: any;
  readonly updatedAt: any;
}

export interface ListPipelinesResponseDto {
  pipelines: PipelineDto[];
}
