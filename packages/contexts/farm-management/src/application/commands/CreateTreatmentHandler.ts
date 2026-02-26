import { createTreatmentId } from '@meteotrack/shared-kernel';
import type {
  TreatmentId,
  TreatmentTypeId,
  FarmId,
  FieldId,
  AccountId,
} from '@meteotrack/shared-kernel';
import { Treatment } from '../../domain/entities/Treatment';
import type { TreatmentCategory, TreatmentProps } from '../../domain/entities/Treatment';
import type { FarmManagementDomainEvent } from '../../domain/events';
import type { TreatmentRepository } from '../../domain/ports/driven/TreatmentRepository';
import type { TreatmentTypeRepository } from '../../domain/ports/driven/TreatmentTypeRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import { TreatmentTypeNotFoundError } from '../../domain/errors';

export interface CreateTreatmentCommand {
  farmId: FarmId;
  accountId: AccountId;
  seasonYear: number;
  treatmentTypeId: TreatmentTypeId;
  fieldIds: FieldId[];
  fieldNames: string[];
  treatedAreaHa: number;
  createdBy: string;
  cropName?: string | null;
  cropVariety?: string | null;
  bbchStage?: string | null;
  plannedDate?: string | null;
  bufferZoneHa?: number | null;
  notes?: string | null;
  sourceType?: TreatmentProps['sourceType'];
  recommendationId?: string | null;
}

export interface CreateTreatmentResult {
  treatmentId: TreatmentId;
}

export class CreateTreatmentHandler {
  constructor(
    private readonly treatmentRepo: TreatmentRepository,
    private readonly typeRepo: TreatmentTypeRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(cmd: CreateTreatmentCommand): Promise<CreateTreatmentResult> {
    // Validate treatment type exists
    const treatmentType = await this.typeRepo.findById(cmd.treatmentTypeId);
    if (!treatmentType) {
      throw new TreatmentTypeNotFoundError(cmd.treatmentTypeId as string);
    }

    const treatment = Treatment.create({
      id: createTreatmentId(crypto.randomUUID()),
      farmId: cmd.farmId,
      accountId: cmd.accountId,
      seasonYear: cmd.seasonYear,
      treatmentTypeId: cmd.treatmentTypeId,
      treatmentTypeName: treatmentType.name,
      category: treatmentType.category,
      fieldIds: cmd.fieldIds,
      fieldNames: cmd.fieldNames,
      treatedAreaHa: cmd.treatedAreaHa,
      createdBy: cmd.createdBy,
      cropName: cmd.cropName,
      cropVariety: cmd.cropVariety,
      bbchStage: cmd.bbchStage,
      plannedDate: cmd.plannedDate,
      bufferZoneHa: cmd.bufferZoneHa,
      notes: cmd.notes,
      sourceType: cmd.sourceType,
      recommendationId: cmd.recommendationId,
    });

    await this.treatmentRepo.save(treatment);

    // Publish domain events
    const events = treatment.clearDomainEvents();
    await this.eventPublisher.publishMany(
      events as unknown as FarmManagementDomainEvent[],
    );

    return { treatmentId: treatment.id };
  }
}
