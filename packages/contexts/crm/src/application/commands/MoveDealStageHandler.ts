import { createDealId, createPipelineStageId } from '@meteotrack/shared-kernel';
import type { DealStatus } from '../../domain/entities/Deal';
import type { DealRepository, PipelineRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';
import { HttpsError } from 'firebase-functions/v2/https';

export interface MoveDealStageCommand {
  dealId: string;
  newStageId: string;
}

export interface MoveDealStageResult {
  success: boolean;
  newStatus: DealStatus;
}

export class MoveDealStageHandler {
  constructor(
    private readonly dealRepo: DealRepository,
    private readonly pipelineRepo: PipelineRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: MoveDealStageCommand): Promise<MoveDealStageResult> {
    const deal = await this.dealRepo.findById(createDealId(cmd.dealId));
    if (!deal) {
      throw new HttpsError('not-found', 'Deal not found');
    }

    // Look up pipeline to get stage type
    const pipeline = await this.pipelineRepo.findById(deal.pipelineId);
    if (!pipeline) {
      throw new HttpsError('not-found', 'Pipeline not found');
    }

    const targetStage = pipeline.stages.find((s) => s.id === cmd.newStageId);
    if (!targetStage) {
      throw new HttpsError('invalid-argument', 'Stage not found in pipeline');
    }

    deal.moveStage(createPipelineStageId(cmd.newStageId), targetStage.type);

    await this.dealRepo.save(deal);

    await this.eventPublisher.publishMany(deal.clearDomainEvents());

    return { success: true, newStatus: deal.status };
  }
}
