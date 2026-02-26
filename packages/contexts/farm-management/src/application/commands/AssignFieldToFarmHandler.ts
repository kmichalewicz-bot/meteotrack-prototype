import { createFieldFarmAssignmentId } from '@meteotrack/shared-kernel';
import type { FieldId, FarmId } from '@meteotrack/shared-kernel';
import { FieldFarmAssignment } from '../../domain/entities/FieldFarmAssignment';
import type { FarmManagementDomainEvent } from '../../domain/events';
import type { FieldRepository } from '../../domain/ports/driven/FieldRepository';
import type { FarmRepository } from '../../domain/ports/driven/FarmRepository';
import type { FieldFarmAssignmentRepository } from '../../domain/ports/driven/FieldFarmAssignmentRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import { FieldNotFoundError, FarmNotFoundError } from '../../domain/errors';

export interface AssignFieldToFarmCommand {
  fieldId: FieldId;
  newFarmId: FarmId;
  seasonYear: number;
  reason?: string;
}

export class AssignFieldToFarmHandler {
  constructor(
    private readonly fieldRepo: FieldRepository,
    private readonly farmRepo: FarmRepository,
    private readonly assignmentRepo: FieldFarmAssignmentRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(cmd: AssignFieldToFarmCommand): Promise<void> {
    const field = await this.fieldRepo.findById(cmd.fieldId);
    if (!field) {
      throw new FieldNotFoundError(cmd.fieldId as string);
    }

    const newFarm = await this.farmRepo.findById(cmd.newFarmId);
    if (!newFarm) {
      throw new FarmNotFoundError(cmd.newFarmId as string);
    }

    const previousFarmId = field.farmId;

    // Update field aggregate
    field.assignToFarm(cmd.newFarmId, cmd.seasonYear);

    // Create assignment record
    const assignment = FieldFarmAssignment.create({
      id: createFieldFarmAssignmentId(crypto.randomUUID()),
      fieldId: cmd.fieldId,
      farmId: cmd.newFarmId,
      seasonYear: cmd.seasonYear,
      reason: cmd.reason,
    });

    // Update farm counters
    const oldFarm = await this.farmRepo.findById(previousFarmId);
    if (oldFarm) {
      oldFarm.decrementFieldCount(field.areaHectares);
      await this.farmRepo.save(oldFarm);
    }
    newFarm.incrementFieldCount(field.areaHectares);

    // Persist
    await Promise.all([
      this.fieldRepo.save(field),
      this.assignmentRepo.save(assignment),
      this.farmRepo.save(newFarm),
    ]);

    // Publish events
    const events = field.clearDomainEvents();
    await this.eventPublisher.publishMany(
      events as unknown as FarmManagementDomainEvent[],
    );
  }
}
