import { createLeadId } from '@meteotrack/shared-kernel';
import type { LeadRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';
import { LeadNotFoundError } from '../../domain/errors';

export interface RejectLeadCommand {
  leadId: string;
  reason: string;
}

export interface RejectLeadResult {
  success: boolean;
}

export class RejectLeadHandler {
  constructor(
    private readonly leadRepo: LeadRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: RejectLeadCommand): Promise<RejectLeadResult> {
    const leadId = createLeadId(cmd.leadId);
    const lead = await this.leadRepo.findById(leadId);

    if (!lead) {
      throw new LeadNotFoundError(cmd.leadId);
    }

    lead.reject(cmd.reason);
    await this.leadRepo.save(lead);
    await this.eventPublisher.publishMany(lead.clearDomainEvents());

    return { success: true };
  }
}
