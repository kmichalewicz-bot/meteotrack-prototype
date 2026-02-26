import { createLeadId } from '@meteotrack/shared-kernel';
import type { LeadRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';
import { LeadNotFoundError } from '../../domain/errors';

export interface UpdateLeadCommand {
  leadId: string;
  firstName?: string | null;
  lastName?: string | null;
  regionId?: string | null;
  estimatedHectares?: number | null;
  estimatedCropTypes?: string[];
  notes?: string | null;
}

export interface UpdateLeadResult {
  success: boolean;
}

export class UpdateLeadHandler {
  constructor(
    private readonly leadRepo: LeadRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: UpdateLeadCommand): Promise<UpdateLeadResult> {
    const leadId = createLeadId(cmd.leadId);
    const lead = await this.leadRepo.findById(leadId);

    if (!lead) {
      throw new LeadNotFoundError(cmd.leadId);
    }

    lead.updateDetails({
      firstName: cmd.firstName,
      lastName: cmd.lastName,
      regionId: cmd.regionId,
      estimatedHectares: cmd.estimatedHectares,
      estimatedCropTypes: cmd.estimatedCropTypes,
      notes: cmd.notes,
    });

    await this.leadRepo.save(lead);
    await this.eventPublisher.publishMany(lead.clearDomainEvents());

    return { success: true };
  }
}
