import type { TreatmentId } from '@meteotrack/shared-kernel';
import type { FarmManagementDomainEvent } from '../../domain/events';
import type { TreatmentRepository } from '../../domain/ports/driven/TreatmentRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import { TreatmentNotFoundError } from '../../domain/errors';

export interface CancelTreatmentCommand {
  treatmentId: TreatmentId;
  reason?: string | null;
}

export class CancelTreatmentHandler {
  constructor(
    private readonly treatmentRepo: TreatmentRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(cmd: CancelTreatmentCommand): Promise<void> {
    const treatment = await this.treatmentRepo.findById(cmd.treatmentId);
    if (!treatment) {
      throw new TreatmentNotFoundError(cmd.treatmentId as string);
    }

    treatment.cancel(cmd.reason ?? undefined);
    await this.treatmentRepo.save(treatment);

    // Publish domain events
    const events = treatment.clearDomainEvents();
    await this.eventPublisher.publishMany(
      events as unknown as FarmManagementDomainEvent[],
    );
  }
}
