import type { Firestore } from 'firebase-admin/firestore';
import type {
  StorageLocationId,
  FarmId,
  AccountId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import {
  createStorageLocationId,
  createFarmId,
} from '@meteotrack/shared-kernel';
import { StorageLocation } from '../../domain/entities/StorageLocation';
import type { StorageLocationProps, StorageLocationType, FuelType, GeoPoint } from '../../domain/entities/StorageLocation';
import type { MeasureUnit } from '../../domain/entities/InventoryItem';
import type { StorageLocationRepository } from '../../domain/ports/driven/StorageLocationRepository';
import { storageLocationsCol, storageLocationDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore <-> Domain mapping
// ---------------------------------------------------------------------------

interface StorageLocationDocument {
  farmId: string;
  name: string;
  type: string;
  capacity: number | null;
  capacityUnit: string | null;
  geoPoint: { lat: number; lng: number } | null;
  fuelType: string | null;
  currentLevel: number | null;
  lowLevelThreshold: number | null;
  lastReadingDate: string | null;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
}

function toDocument(loc: StorageLocation): StorageLocationDocument {
  return {
    farmId: loc.farmId as string,
    name: loc.name,
    type: loc.locationType,
    capacity: loc.capacity,
    capacityUnit: loc.capacityUnit,
    geoPoint: loc.geoPoint,
    fuelType: loc.fuelType,
    currentLevel: loc.currentLevel,
    lowLevelThreshold: loc.lowLevelThreshold,
    lastReadingDate: loc.lastReadingDate,
    createdAt: loc.createdAt as { seconds: number; nanoseconds: number },
    updatedAt: loc.updatedAt as { seconds: number; nanoseconds: number },
  };
}

function toDomain(id: string, data: StorageLocationDocument): StorageLocation {
  const props: StorageLocationProps = {
    farmId: createFarmId(data.farmId),
    name: data.name,
    type: data.type as StorageLocationType,
    capacity: data.capacity ?? null,
    capacityUnit: (data.capacityUnit as MeasureUnit) ?? null,
    geoPoint: (data.geoPoint as GeoPoint) ?? null,
    fuelType: (data.fuelType as FuelType) ?? null,
    currentLevel: data.currentLevel ?? null,
    lowLevelThreshold: data.lowLevelThreshold ?? null,
    lastReadingDate: data.lastReadingDate ?? null,
    createdAt: data.createdAt as Timestamp,
    updatedAt: data.updatedAt as Timestamp,
  };
  return StorageLocation.reconstitute(createStorageLocationId(id), props);
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestoreStorageLocationRepository implements StorageLocationRepository {
  constructor(
    private readonly db: Firestore,
    private readonly accountId: AccountId,
    private readonly farmId: FarmId,
  ) {}

  async findById(id: StorageLocationId): Promise<StorageLocation | null> {
    const snap = await storageLocationDoc(this.db, this.accountId, this.farmId, id as string).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as StorageLocationDocument);
  }

  async save(location: StorageLocation): Promise<void> {
    const ref = storageLocationDoc(this.db, this.accountId, this.farmId, location.id as string);
    await ref.set(toDocument(location), { merge: true });
  }

  async delete(id: StorageLocationId): Promise<void> {
    await storageLocationDoc(this.db, this.accountId, this.farmId, id as string).delete();
  }

  async findByFarmId(farmId: FarmId): Promise<StorageLocation[]> {
    const snap = await storageLocationsCol(this.db, this.accountId, farmId).get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as StorageLocationDocument));
  }

  async findTanksByFarmId(farmId: FarmId): Promise<StorageLocation[]> {
    const snap = await storageLocationsCol(this.db, this.accountId, farmId)
      .where('type', '==', 'TANK')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as StorageLocationDocument));
  }
}
