import { createFieldId, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  FieldId,
  FarmId,
  AccountId,
  LpisParcelId,
} from '@meteotrack/shared-kernel';
import type { GeoPolygon, GeoPoint } from '@meteotrack/shared-kernel';
import { Field } from '../../domain/entities/Field';
import type { SoilCategory } from '../../domain/entities/Field';
import type { BoundarySource, FarmManagementDomainEvent } from '../../domain/events';
import type { FieldRepository } from '../../domain/ports/driven/FieldRepository';
import type { FarmRepository } from '../../domain/ports/driven/FarmRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import { FarmNotFoundError } from '../../domain/errors';

export interface CreateFieldCommand {
  farmId: FarmId;
  accountId: AccountId;
  name: string;
  displayColor?: string;
  boundary?: GeoPolygon | null;
  boundarySource?: BoundarySource | null;
  areaHectares?: number;
  centroid?: GeoPoint | null;
  soilCategory?: SoilCategory | null;
  lpisParcelId?: LpisParcelId | null;
  createdBy: string;
}

export interface CreateFieldResult {
  fieldId: FieldId;
}

export class CreateFieldHandler {
  constructor(
    private readonly fieldRepo: FieldRepository,
    private readonly farmRepo: FarmRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(cmd: CreateFieldCommand): Promise<CreateFieldResult> {
    // Validate farm exists
    const farm = await this.farmRepo.findById(cmd.farmId);
    if (!farm) {
      throw new FarmNotFoundError(cmd.farmId as string);
    }

    const fieldId = createFieldId(crypto.randomUUID());

    const field = Field.create({
      id: fieldId,
      farmId: cmd.farmId,
      accountId: cmd.accountId,
      name: cmd.name,
      displayColor: cmd.displayColor,
      boundary: cmd.boundary,
      boundarySource: cmd.boundarySource,
      areaHectares: cmd.areaHectares,
      centroid: cmd.centroid,
      soilCategory: cmd.soilCategory,
      lpisParcelId: cmd.lpisParcelId,
      createdBy: cmd.createdBy,
    });

    // Persist
    await this.fieldRepo.save(field);

    // Update farm counters
    farm.incrementFieldCount(field.areaHectares);
    await this.farmRepo.save(farm);

    // Publish domain events
    const events = field.clearDomainEvents();
    await this.eventPublisher.publishMany(
      events as unknown as FarmManagementDomainEvent[],
    );

    return { fieldId };
  }
}
