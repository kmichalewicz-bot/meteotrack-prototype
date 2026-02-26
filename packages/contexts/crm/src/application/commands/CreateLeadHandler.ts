import { createLeadId, createUserId, createCampaignId } from '@meteotrack/shared-kernel';
import type { LeadId, UserId } from '@meteotrack/shared-kernel';
import { Lead } from '../../domain/entities/Lead';
import type { LeadSource } from '../../domain/entities/Lead';
import type { LeadRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

export interface CreateLeadCommand {
  phoneNumber: string;
  firstName?: string | null;
  lastName?: string | null;
  regionId?: string | null;
  estimatedHectares?: number | null;
  estimatedCropTypes?: string[];
  source: LeadSource;
  assignedTo?: string | null;
  campaignId?: string | null;
  notes?: string | null;
  tags?: string[];
  ownerId: UserId;
}

export interface CreateLeadResult {
  leadId: LeadId;
}

export class CreateLeadHandler {
  constructor(
    private readonly leadRepo: LeadRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: CreateLeadCommand): Promise<CreateLeadResult> {
    const leadId = createLeadId(crypto.randomUUID());

    const lead = Lead.create({
      id: leadId,
      phoneNumber: cmd.phoneNumber,
      firstName: cmd.firstName,
      lastName: cmd.lastName,
      regionId: cmd.regionId,
      estimatedHectares: cmd.estimatedHectares,
      estimatedCropTypes: cmd.estimatedCropTypes,
      source: cmd.source,
      assignedTo: cmd.assignedTo ? createUserId(cmd.assignedTo) : null,
      campaignId: cmd.campaignId ? createCampaignId(cmd.campaignId) : null,
      notes: cmd.notes,
      tags: cmd.tags,
    });

    await this.leadRepo.save(lead);
    await this.eventPublisher.publishMany(lead.clearDomainEvents());

    return { leadId };
  }
}
