import { HttpsError } from 'firebase-functions/v2/https';
import { createPipelineId } from '@meteotrack/shared-kernel';
import type { PipelineStageProps } from '../../domain/entities/Pipeline';
import type { PipelineRepository } from '../../domain/ports/driven';

export interface UpdatePipelineCommand {
  pipelineId: string;
  // Basic updates
  name?: string;
  description?: string | null;
  // Stage operations
  stages?: PipelineStageProps[];
  addStage?: PipelineStageProps;
  removeStageId?: string;
  reorderStageIds?: string[];
  // Default flag
  setDefault?: boolean;
}

export interface UpdatePipelineResult {
  success: boolean;
}

export class UpdatePipelineHandler {
  constructor(private readonly pipelineRepo: PipelineRepository) {}

  async execute(cmd: UpdatePipelineCommand): Promise<UpdatePipelineResult> {
    const pipeline = await this.pipelineRepo.findById(createPipelineId(cmd.pipelineId));
    if (!pipeline) {
      throw new HttpsError('not-found', 'Pipeline not found');
    }

    // Update name/description
    if (cmd.name || cmd.description !== undefined) {
      pipeline.updateDetails({
        name: cmd.name,
        description: cmd.description,
      });
    }

    // Replace all stages if provided
    if (cmd.stages) {
      // Remove existing stages
      for (const s of pipeline.stages) {
        pipeline.removeStage(s.id);
      }
      // Add new stages
      for (const stage of cmd.stages) {
        pipeline.addStage(stage);
      }
    }

    // Add a single stage
    if (cmd.addStage) {
      pipeline.addStage(cmd.addStage);
    }

    // Remove a single stage
    if (cmd.removeStageId) {
      pipeline.removeStage(cmd.removeStageId);
    }

    // Reorder stages
    if (cmd.reorderStageIds) {
      pipeline.reorderStages(cmd.reorderStageIds);
    }

    // Set as default
    if (cmd.setDefault) {
      pipeline.setDefault();
    }

    await this.pipelineRepo.save(pipeline);

    return { success: true };
  }
}
