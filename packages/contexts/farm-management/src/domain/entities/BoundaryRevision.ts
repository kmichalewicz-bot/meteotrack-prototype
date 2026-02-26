import { Entity } from '@meteotrack/shared-kernel';
import type {
  BoundaryRevisionId,
  FieldId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import type { GeoPolygon } from '@meteotrack/shared-kernel';
import type { BoundarySource } from '../events';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface BoundaryRevisionProps {
  readonly fieldId: FieldId;
  readonly boundary: GeoPolygon;
  readonly source: BoundarySource;
  readonly areaHectares: number;
  readonly reason: string;
  readonly createdAt: Timestamp;
  readonly createdBy: string;
}

// ---------------------------------------------------------------------------
// Entity (immutable audit record)
// ---------------------------------------------------------------------------

export class BoundaryRevision extends Entity<BoundaryRevisionId> {
  private readonly props: BoundaryRevisionProps;

  private constructor(
    id: BoundaryRevisionId,
    props: BoundaryRevisionProps,
  ) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity ----------------------------------------------

  static create(params: {
    id: BoundaryRevisionId;
    fieldId: FieldId;
    boundary: GeoPolygon;
    source: BoundarySource;
    areaHectares: number;
    reason: string;
    createdAt: Timestamp;
    createdBy: string;
  }): BoundaryRevision {
    const props: BoundaryRevisionProps = {
      fieldId: params.fieldId,
      boundary: params.boundary,
      source: params.source,
      areaHectares: params.areaHectares,
      reason: params.reason,
      createdAt: params.createdAt,
      createdBy: params.createdBy,
    };

    return new BoundaryRevision(params.id, props);
  }

  // -- Factory: reconstitute from persistence ---------------------------

  static reconstitute(
    id: BoundaryRevisionId,
    props: BoundaryRevisionProps,
  ): BoundaryRevision {
    return new BoundaryRevision(id, props);
  }

  // -- Getters ----------------------------------------------------------

  get fieldId(): FieldId { return this.props.fieldId; }
  get boundary(): GeoPolygon { return this.props.boundary; }
  get source(): BoundarySource { return this.props.source; }
  get areaHectares(): number { return this.props.areaHectares; }
  get reason(): string { return this.props.reason; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get createdBy(): string { return this.props.createdBy; }
}
