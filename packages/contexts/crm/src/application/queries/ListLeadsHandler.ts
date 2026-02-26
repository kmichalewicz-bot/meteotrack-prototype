import type { LeadRepository, LeadSearchFilters } from '../../domain/ports/driven';

export interface ListLeadsQuery {
  query?: string | null;
  status?: string;
  source?: string;
  assignedTo?: string;
  campaignId?: string;
  tags?: string[];
  limit?: number;
  offset?: number;
}

export interface LeadQueryDto {
  id: string;
  phoneNumber: string;
  firstName: string | null;
  lastName: string | null;
  regionId: string | null;
  estimatedHectares: number | null;
  estimatedCropTypes: string[];
  source: string;
  pipelineStatus: string;
  assignedTo: string | null;
  campaignId: string | null;
  notes: string | null;
  tags: string[];
  lastContactedAt: unknown;
  nextFollowUpAt: unknown;
  rejectionReason: string | null;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ListLeadsResult {
  leads: LeadQueryDto[];
  total: number;
}

function toDto(lead: any): LeadQueryDto {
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

export class ListLeadsHandler {
  constructor(private readonly leadRepo: LeadRepository) {}

  async execute(query: ListLeadsQuery): Promise<ListLeadsResult> {
    const filters: LeadSearchFilters = {
      status: query.status,
      source: query.source,
      assignedTo: query.assignedTo,
      campaignId: query.campaignId,
      tags: query.tags,
    };

    const { leads, total } = await this.leadRepo.search(
      query.query ?? null,
      filters,
      query.limit ?? 50,
      query.offset ?? 0,
    );

    return {
      leads: leads.map(toDto),
      total,
    };
  }
}
