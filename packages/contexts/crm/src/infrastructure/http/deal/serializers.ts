import type { Deal } from '../../../domain/entities/Deal';
import type { DealDto } from './dtos/DealQueryDto';

export function serializeDeal(deal: Deal): DealDto {
  return {
    id: deal.id as string,
    name: deal.name,
    companyId: deal.companyId as string,
    contactId: deal.contactId as string,
    pipelineId: deal.pipelineId as string,
    stageId: deal.stageId as string,
    value: deal.value,
    currency: deal.currency,
    season: deal.season,
    expectedCloseDate: deal.expectedCloseDate,
    stageEnteredAt: deal.stageEnteredAt,
    lineItems: deal.lineItems,
    ownerId: deal.ownerId as string,
    lostReason: deal.lostReason,
    notes: deal.notes,
    tags: deal.tags,
    status: deal.status,
    createdAt: deal.createdAt,
    updatedAt: deal.updatedAt,
  };
}
