import { Entity, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  StorageLocationId,
  FarmId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import type { MeasureUnit } from './InventoryItem';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type StorageLocationType = 'BUILDING' | 'TANK' | 'SILO' | 'FIELD' | 'OTHER';

export type FuelType = 'DIESEL' | 'ADBLUE' | 'GASOLINE' | 'LPG';

export interface GeoPoint {
  readonly lat: number;
  readonly lng: number;
}

export interface StorageLocationProps {
  readonly farmId: FarmId;
  readonly name: string;
  readonly type: StorageLocationType;
  readonly capacity: number | null;
  readonly capacityUnit: MeasureUnit | null;
  readonly geoPoint: GeoPoint | null;
  readonly fuelType: FuelType | null;
  readonly currentLevel: number | null;
  readonly lowLevelThreshold: number | null;
  readonly lastReadingDate: string | null;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class StorageLocation extends Entity<StorageLocationId> {
  private props: StorageLocationProps;

  private constructor(id: StorageLocationId, props: StorageLocationProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity ------------------------------------------------

  static create(params: {
    id: StorageLocationId;
    farmId: FarmId;
    name: string;
    type: StorageLocationType;
    capacity?: number | null;
    capacityUnit?: MeasureUnit | null;
    geoPoint?: GeoPoint | null;
    fuelType?: FuelType | null;
    lowLevelThreshold?: number | null;
  }): StorageLocation {
    const now = createTimestamp();

    const props: StorageLocationProps = {
      farmId: params.farmId,
      name: params.name,
      type: params.type,
      capacity: params.capacity ?? null,
      capacityUnit: params.capacityUnit ?? null,
      geoPoint: params.geoPoint ?? null,
      fuelType: params.fuelType ?? null,
      currentLevel: null,
      lowLevelThreshold: params.lowLevelThreshold ?? null,
      lastReadingDate: null,
      createdAt: now,
      updatedAt: now,
    };

    return new StorageLocation(params.id, props);
  }

  // -- Factory: reconstitute from persistence -----------------------------

  static reconstitute(id: StorageLocationId, props: StorageLocationProps): StorageLocation {
    return new StorageLocation(id, props);
  }

  // -- Getters ------------------------------------------------------------

  get farmId(): FarmId { return this.props.farmId; }
  get name(): string { return this.props.name; }
  get locationType(): StorageLocationType { return this.props.type; }
  get capacity(): number | null { return this.props.capacity; }
  get capacityUnit(): MeasureUnit | null { return this.props.capacityUnit; }
  get geoPoint(): GeoPoint | null { return this.props.geoPoint; }
  get fuelType(): FuelType | null { return this.props.fuelType; }
  get currentLevel(): number | null { return this.props.currentLevel; }
  get lowLevelThreshold(): number | null { return this.props.lowLevelThreshold; }
  get lastReadingDate(): string | null { return this.props.lastReadingDate; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }

  // -- Commands -----------------------------------------------------------

  updateLevel(level: number, readingDate: string): void {
    this.props = {
      ...this.props,
      currentLevel: level,
      lastReadingDate: readingDate,
      updatedAt: createTimestamp(),
    };
  }

  updateName(name: string): void {
    this.props = {
      ...this.props,
      name,
      updatedAt: createTimestamp(),
    };
  }

  updateCapacity(capacity: number, unit: MeasureUnit): void {
    this.props = {
      ...this.props,
      capacity,
      capacityUnit: unit,
      updatedAt: createTimestamp(),
    };
  }

  updateGeoPoint(geoPoint: GeoPoint | null): void {
    this.props = {
      ...this.props,
      geoPoint,
      updatedAt: createTimestamp(),
    };
  }
}
