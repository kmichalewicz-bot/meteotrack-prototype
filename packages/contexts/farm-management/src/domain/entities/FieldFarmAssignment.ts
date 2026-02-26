import { Entity, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  FieldFarmAssignmentId,
  FieldId,
  FarmId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FieldFarmAssignmentProps {
  readonly fieldId: FieldId;
  readonly farmId: FarmId;
  readonly seasonYear: number;
  readonly reason: string | null;
  readonly createdAt: Timestamp;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class FieldFarmAssignment extends Entity<FieldFarmAssignmentId> {
  private props: FieldFarmAssignmentProps;

  private constructor(
    id: FieldFarmAssignmentId,
    props: FieldFarmAssignmentProps,
  ) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity ----------------------------------------------

  static create(params: {
    id: FieldFarmAssignmentId;
    fieldId: FieldId;
    farmId: FarmId;
    seasonYear: number;
    reason?: string | null;
  }): FieldFarmAssignment {
    const props: FieldFarmAssignmentProps = {
      fieldId: params.fieldId,
      farmId: params.farmId,
      seasonYear: params.seasonYear,
      reason: params.reason ?? null,
      createdAt: createTimestamp(),
    };

    return new FieldFarmAssignment(params.id, props);
  }

  // -- Factory: reconstitute from persistence ---------------------------

  static reconstitute(
    id: FieldFarmAssignmentId,
    props: FieldFarmAssignmentProps,
  ): FieldFarmAssignment {
    return new FieldFarmAssignment(id, props);
  }

  // -- Getters ----------------------------------------------------------

  get fieldId(): FieldId { return this.props.fieldId; }
  get farmId(): FarmId { return this.props.farmId; }
  get seasonYear(): number { return this.props.seasonYear; }
  get reason(): string | null { return this.props.reason; }
  get createdAt(): Timestamp { return this.props.createdAt; }
}
