import type { PipelineStageDto } from './PipelineStageDto';

export interface UpdatePipelineRequestDto {
  pipelineId: string;
  // Basic updates
  name?: string;
  description?: string | null;
  // Stage operations
  stages?: PipelineStageDto[]; // Replace all stages
  addStage?: PipelineStageDto; // Add single stage
  removeStageId?: string; // Remove single stage
  reorderStageIds?: string[]; // Reorder stages by IDs
  // Default flag
  setDefault?: boolean;
}

export interface UpdatePipelineResponseDto {
  success: boolean;
}
