import { createPipelineId, createPipelineStageId } from '@meteotrack/shared-kernel';
import type { Deal } from '../../domain/entities/Deal';
import type { DealRepository, PipelineRepository } from '../../domain/ports/driven';
import { HttpsError } from 'firebase-functions/v2/https';

export interface ListDealsByStageQuery {
  pipelineId: string;
}

export interface StageWithDeals {
  stageId: string;
  stageName: string;
  color: string;
  probability: number;
  rottingDays: number | null;
  type: string;
  deals: ReadonlyArray<Deal>;
  totalValue: number;
}

export interface ListDealsByStageResult {
  pipelineId: string;
  stages: StageWithDeals[];
}

export class ListDealsByStageHandler {
  constructor(
    private readonly dealRepo: DealRepository,
    private readonly pipelineRepo: PipelineRepository,
  ) {}

  async execute(query: ListDealsByStageQuery): Promise<ListDealsByStageResult> {
    const pipeline = await this.pipelineRepo.findById(createPipelineId(query.pipelineId));
    if (!pipeline) {
      throw new HttpsError('not-found', 'Pipeline not found');
    }

    const stages = await Promise.all(
      pipeline.stages.map(async (stage) => {
        const deals = await this.dealRepo.listByStage(
          pipeline.id,
          createPipelineStageId(stage.id),
        );
        return {
          stageId: stage.id,
          stageName: stage.name,
          color: stage.color,
          probability: stage.probability,
          rottingDays: stage.rottingDays,
          type: stage.type,
          deals,
          totalValue: deals.reduce((sum, d) => sum + d.value, 0),
        };
      }),
    );

    return {
      pipelineId: query.pipelineId,
      stages,
    };
  }
}
