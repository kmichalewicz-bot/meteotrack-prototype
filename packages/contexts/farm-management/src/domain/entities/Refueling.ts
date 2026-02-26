import { Entity } from '@meteotrack/shared-kernel';
import type {
  RefuelingId,
  StorageLocationId,
  FarmId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type MeterUnit = 'mth' | 'km';

export interface RefuelingProps {
  readonly tankId: StorageLocationId;
  readonly equipmentId: string;
  readonly equipmentName: string;
  readonly farmId: FarmId;
  readonly quantity: number;
  readonly meterReading: number | null;
  readonly meterUnit: MeterUnit | null;
  readonly costPerLiter: number | null;
  readonly totalCost: number | null;
  readonly createdAt: Timestamp;
  readonly createdBy: string;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class Refueling extends Entity<RefuelingId> {
  private props: RefuelingProps;

  private constructor(id: RefuelingId, props: RefuelingProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity ------------------------------------------------

  static create(params: {
    id: RefuelingId;
    tankId: StorageLocationId;
    equipmentId: string;
    equipmentName: string;
    farmId: FarmId;
    quantity: number;
    createdAt: Timestamp;
    createdBy: string;
    meterReading?: number | null;
    meterUnit?: MeterUnit | null;
    costPerLiter?: number | null;
    totalCost?: number | null;
  }): Refueling {
    const props: RefuelingProps = {
      tankId: params.tankId,
      equipmentId: params.equipmentId,
      equipmentName: params.equipmentName,
      farmId: params.farmId,
      quantity: params.quantity,
      meterReading: params.meterReading ?? null,
      meterUnit: params.meterUnit ?? null,
      costPerLiter: params.costPerLiter ?? null,
      totalCost: params.totalCost ?? null,
      createdAt: params.createdAt,
      createdBy: params.createdBy,
    };

    return new Refueling(params.id, props);
  }

  // -- Factory: reconstitute from persistence -----------------------------

  static reconstitute(id: RefuelingId, props: RefuelingProps): Refueling {
    return new Refueling(id, props);
  }

  // -- Getters ------------------------------------------------------------

  get tankId(): StorageLocationId { return this.props.tankId; }
  get equipmentId(): string { return this.props.equipmentId; }
  get equipmentName(): string { return this.props.equipmentName; }
  get farmId(): FarmId { return this.props.farmId; }
  get quantity(): number { return this.props.quantity; }
  get meterReading(): number | null { return this.props.meterReading; }
  get meterUnit(): MeterUnit | null { return this.props.meterUnit; }
  get costPerLiter(): number | null { return this.props.costPerLiter; }
  get totalCost(): number | null { return this.props.totalCost; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get createdBy(): string { return this.props.createdBy; }
}
