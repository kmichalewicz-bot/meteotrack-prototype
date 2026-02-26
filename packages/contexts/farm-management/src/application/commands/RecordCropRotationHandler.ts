import { createCropRotationEntryId } from '@meteotrack/shared-kernel';
import type { FieldId, CropRotationEntryId, Timestamp } from '@meteotrack/shared-kernel';
import { CropRotationEntry } from '../../domain/entities/CropRotationEntry';
import type { SeasonType } from '../../domain/entities/CropRotationEntry';
import type { FarmManagementDomainEvent } from '../../domain/events';
import type { FieldRepository } from '../../domain/ports/driven/FieldRepository';
import type { CropRotationRepository } from '../../domain/ports/driven/CropRotationRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import { FieldNotFoundError } from '../../domain/errors';

export interface RecordCropRotationCommand {
  fieldId: FieldId;
  seasonYear: number;
  seasonType: SeasonType;
  cropName: string;
  cropVariety?: string | null;
  sowingDate?: Timestamp | null;
  capCompliant?: boolean;
  notes?: string | null;
}

export interface RecordCropRotationResult {
  entryId: CropRotationEntryId;
}

export class RecordCropRotationHandler {
  constructor(
    private readonly fieldRepo: FieldRepository,
    private readonly cropRotationRepo: CropRotationRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(
    cmd: RecordCropRotationCommand,
  ): Promise<RecordCropRotationResult> {
    const field = await this.fieldRepo.findById(cmd.fieldId);
    if (!field) {
      throw new FieldNotFoundError(cmd.fieldId as string);
    }

    const entryId = createCropRotationEntryId(crypto.randomUUID());

    const entry = CropRotationEntry.create({
      id: entryId,
      fieldId: cmd.fieldId,
      seasonYear: cmd.seasonYear,
      seasonType: cmd.seasonType,
      cropName: cmd.cropName,
      cropVariety: cmd.cropVariety,
      sowingDate: cmd.sowingDate,
      capCompliant: cmd.capCompliant,
      notes: cmd.notes,
    });

    // Update denormalized crop info on field if this is 'main' season
    if (cmd.seasonType === 'main') {
      field.updateCrop(cmd.cropName, cmd.cropVariety ?? null, entryId);
    }

    // Persist
    await Promise.all([
      this.cropRotationRepo.save(entry),
      this.fieldRepo.save(field),
    ]);

    // Publish events
    const events = field.clearDomainEvents();
    await this.eventPublisher.publishMany(
      events as unknown as FarmManagementDomainEvent[],
    );

    return { entryId };
  }
}
