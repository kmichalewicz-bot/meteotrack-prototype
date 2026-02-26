import {
  createDealId,
  createCompanyId,
  createContactId,
  createPipelineId,
  createPipelineStageId,
} from '@meteotrack/shared-kernel';
import type { DealId, UserId, Timestamp } from '@meteotrack/shared-kernel';
import { Deal } from '../../domain/entities/Deal';
import type { DealLineItemProps } from '../../domain/entities/Deal';
import type { DealRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

export interface CreateDealCommand {
  name: string;
  companyId: string;
  contactId: string;
  pipelineId: string;
  stageId: string;
  season: string;
  expectedCloseDate?: Timestamp | null;
  lineItems?: DealLineItemProps[];
  ownerId: UserId;
  notes?: string | null;
  tags?: string[];
}

export interface CreateDealResult {
  dealId: DealId;
}

export class CreateDealHandler {
  constructor(
    private readonly dealRepo: DealRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: CreateDealCommand): Promise<CreateDealResult> {
    const dealId = createDealId(crypto.randomUUID());

    const deal = Deal.create({
      id: dealId,
      name: cmd.name,
      companyId: createCompanyId(cmd.companyId),
      contactId: createContactId(cmd.contactId),
      pipelineId: createPipelineId(cmd.pipelineId),
      stageId: createPipelineStageId(cmd.stageId),
      season: cmd.season,
      expectedCloseDate: cmd.expectedCloseDate,
      lineItems: cmd.lineItems,
      ownerId: cmd.ownerId,
      notes: cmd.notes,
      tags: cmd.tags,
    });

    await this.dealRepo.save(deal);

    await this.eventPublisher.publishMany(deal.clearDomainEvents());

    return { dealId };
  }
}
