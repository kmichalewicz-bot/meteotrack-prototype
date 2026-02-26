import { createPipelineId } from '@meteotrack/shared-kernel';
import type { PipelineId } from '@meteotrack/shared-kernel';
import { Pipeline } from '../../domain/entities/Pipeline';
import type { PipelineStageProps } from '../../domain/entities/Pipeline';
import type { PipelineRepository } from '../../domain/ports/driven';

export interface CreatePipelineCommand {
  name: string;
  description?: string | null;
  isDefault?: boolean;
  stages?: PipelineStageProps[];
}

export interface CreatePipelineResult {
  pipelineId: PipelineId;
}

export class CreatePipelineHandler {
  constructor(private readonly pipelineRepo: PipelineRepository) {}

  async execute(cmd: CreatePipelineCommand): Promise<CreatePipelineResult> {
    const pipelineId = createPipelineId(crypto.randomUUID());

    const pipeline = Pipeline.create({
      id: pipelineId,
      name: cmd.name,
      description: cmd.description,
      isDefault: cmd.isDefault,
      stages: cmd.stages,
    });

    await this.pipelineRepo.save(pipeline);

    return { pipelineId };
  }
}
