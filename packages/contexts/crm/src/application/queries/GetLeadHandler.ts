import { createLeadId } from '@meteotrack/shared-kernel';
import type { LeadRepository } from '../../domain/ports/driven';
import { LeadNotFoundError } from '../../domain/errors';
import type { LeadQueryDto } from './ListLeadsHandler';

export interface GetLeadQuery {
  leadId: string;
}

export class GetLeadHandler {
  constructor(private readonly leadRepo: LeadRepository) {}

  async execute(query: GetLeadQuery): Promise<LeadQueryDto> {
    const lead = await this.leadRepo.findById(createLeadId(query.leadId));

    if (!lead) {
      throw new LeadNotFoundError(query.leadId);
    }

    return {
      id: lead.id as string,
      phoneNumber: lead.phoneNumber,
      firstName: lead.firstName,
      lastName: lead.lastName,
      regionId: lead.regionId,
      estimatedHectares: lead.estimatedHectares,
      estimatedCropTypes: lead.estimatedCropTypes,
      source: lead.source,
      pipelineStatus: lead.pipelineStatus,
      assignedTo: lead.assignedTo as string | null,
      campaignId: lead.campaignId as string | null,
      notes: lead.notes,
      tags: lead.tags,
      lastContactedAt: lead.lastContactedAt,
      nextFollowUpAt: lead.nextFollowUpAt,
      rejectionReason: lead.rejectionReason,
      createdAt: lead.createdAt,
      updatedAt: lead.updatedAt,
    };
  }
}
