import { createLeadId } from '@meteotrack/shared-kernel';
import type { LeadRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';
import { LeadNotFoundError } from '../../domain/errors';

export interface QualifyLeadCommand {
  leadId: string;
}

export interface QualifyLeadResult {
  success: boolean;
}

export class QualifyLeadHandler {
  constructor(
    private readonly leadRepo: LeadRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: QualifyLeadCommand): Promise<QualifyLeadResult> {
    const leadId = createLeadId(cmd.leadId);
    const lead = await this.leadRepo.findById(leadId);

    if (!lead) {
      throw new LeadNotFoundError(cmd.leadId);
    }

    lead.qualify();
    await this.leadRepo.save(lead);
    await this.eventPublisher.publishMany(lead.clearDomainEvents());

    return { success: true };
  }
}
