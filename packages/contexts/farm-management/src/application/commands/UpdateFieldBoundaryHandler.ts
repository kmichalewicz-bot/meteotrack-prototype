import { createBoundaryRevisionId, createTimestamp } from '@meteotrack/shared-kernel';
import type { FieldId, AccountId } from '@meteotrack/shared-kernel';
import type { GeoPolygon, GeoPoint } from '@meteotrack/shared-kernel';
import { BoundaryRevision } from '../../domain/entities/BoundaryRevision';
import type { BoundarySource, FarmManagementDomainEvent } from '../../domain/events';
import type { FieldRepository } from '../../domain/ports/driven/FieldRepository';
import type { BoundaryRevisionRepository } from '../../domain/ports/driven/BoundaryRevisionRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import { FieldNotFoundError, InvalidBoundaryError } from '../../domain/errors';

export interface UpdateFieldBoundaryCommand {
  fieldId: FieldId;
  accountId: AccountId;
  boundary: GeoPolygon;
  source: BoundarySource;
  areaHectares: number;
  centroid: GeoPoint;
  reason: string;
  updatedBy: string;
}

export class UpdateFieldBoundaryHandler {
  constructor(
    private readonly fieldRepo: FieldRepository,
    private readonly revisionRepo: BoundaryRevisionRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(cmd: UpdateFieldBoundaryCommand): Promise<void> {
    const field = await this.fieldRepo.findById(cmd.fieldId);
    if (!field) {
      throw new FieldNotFoundError(cmd.fieldId as string);
    }

    // Basic validation
    if (
      !cmd.boundary.coordinates ||
      cmd.boundary.coordinates.length === 0 ||
      cmd.boundary.coordinates[0].length < 4
    ) {
      throw new InvalidBoundaryError(
        'Polygon must have at least 4 coordinate pairs (3 vertices + closing point)',
      );
    }

    if (cmd.areaHectares <= 0) {
      throw new InvalidBoundaryError('Area must be positive');
    }

    // Update aggregate
    field.updateBoundary(
      cmd.boundary,
      cmd.source,
      cmd.areaHectares,
      cmd.centroid,
    );

    // Create audit revision
    const revision = BoundaryRevision.create({
      id: createBoundaryRevisionId(crypto.randomUUID()),
      fieldId: cmd.fieldId,
      boundary: cmd.boundary,
      source: cmd.source,
      areaHectares: cmd.areaHectares,
      reason: cmd.reason,
      createdAt: createTimestamp(),
      createdBy: cmd.updatedBy,
    });

    // Persist
    await Promise.all([
      this.fieldRepo.save(field),
      this.revisionRepo.save(revision),
    ]);

    // Publish events
    const events = field.clearDomainEvents();
    await this.eventPublisher.publishMany(
      events as unknown as FarmManagementDomainEvent[],
    );
  }
}
