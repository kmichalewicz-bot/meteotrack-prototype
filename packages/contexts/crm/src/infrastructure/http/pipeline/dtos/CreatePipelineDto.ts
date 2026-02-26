import type { PipelineStageDto } from './PipelineStageDto';

export interface CreatePipelineRequestDto {
  name: string;
  description?: string | null;
  isDefault?: boolean;
  stages?: PipelineStageDto[];
}

export interface CreatePipelineResponseDto {
  pipelineId: string;
}
