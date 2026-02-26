import type { Firestore } from 'firebase-admin/firestore';
import { FieldValue } from 'firebase-admin/firestore';
import type {
  FieldId,
  FarmId,
  AccountId,
  CadastralParcelId,
  CropRotationEntryId,
  LpisParcelId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import {
  createFieldId,
  createFarmId,
  createAccountId,
  createCadastralParcelId,
  createCropRotationEntryId,
  createLpisParcelId,
} from '@meteotrack/shared-kernel';
import type { GeoPolygon, GeoPoint } from '@meteotrack/shared-kernel';
import { Field } from '../../domain/entities/Field';
import type { FieldProps, FieldStatus, SoilCategory, FormalDesignation } from '../../domain/entities/Field';
import type { BoundarySource } from '../../domain/events';
import type { FieldRepository } from '../../domain/ports/driven/FieldRepository';
import { fieldsCol, fieldDoc } from './collections';
import geohash from 'ngeohash';

// ---------------------------------------------------------------------------
// Firestore ↔ Domain mapping
// ---------------------------------------------------------------------------

interface FieldDocument {
  farmId: string;
  accountId: string;
  name: string;
  formalDesignations: Array<{
    seasonYear: number;
    designation: string;
    applicationId: string | null;
  }>;
  displayColor: string;
  status: string;
  boundary: { type: 'Polygon'; coordinates: string } | null;
  boundarySource: string | null;
  areaHectares: number;
  centroid: { latitude: number; longitude: number } | null;
  geohash?: string;
  geohashPrecision6?: string;
  geohashPrecision5?: string;
  cadastralParcelIds: string[];
  soilCategory: string | null;
  lpisParcelId: string | null;
  currentCropRotationEntryId: string | null;
  currentCropName: string | null;
  currentCropVariety: string | null;
  previousCropName: string | null;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
  createdBy: string;
}

function toDocument(field: Field): FieldDocument {
  let geohashes = {};

  if (field.centroid) {
    const { latitude, longitude } = field.centroid;
    geohashes = {
      geohash: geohash.encode(latitude, longitude, 7),
      geohashPrecision6: geohash.encode(latitude, longitude, 6),
      geohashPrecision5: geohash.encode(latitude, longitude, 5),
    };
  }

  return {
    farmId: field.farmId as string,
    accountId: field.accountId as string,
    name: field.name,
    formalDesignations: field.formalDesignations as FormalDesignation[],
    displayColor: field.displayColor,
    status: field.status,
    boundary: field.boundary
      ? { type: 'Polygon', coordinates: JSON.stringify(field.boundary.coordinates) }
      : null,
    boundarySource: field.boundarySource,
    areaHectares: field.areaHectares,
    centroid: field.centroid as { latitude: number; longitude: number } | null,
    ...geohashes,
    cadastralParcelIds: [...field.cadastralParcelIds] as string[],
    soilCategory: field.soilCategory,
    lpisParcelId: field.lpisParcelId as string | null,
    currentCropRotationEntryId: field.currentCropRotationEntryId as string | null,
    currentCropName: field.currentCropName,
    currentCropVariety: field.currentCropVariety,
    previousCropName: field.previousCropName,
    createdAt: field.createdAt as { seconds: number; nanoseconds: number },
    updatedAt: field.updatedAt as { seconds: number; nanoseconds: number },
    createdBy: field.createdBy,
  };
}

function toDomain(id: string, data: FieldDocument): Field {
  const props: FieldProps = {
    farmId: createFarmId(data.farmId),
    accountId: createAccountId(data.accountId),
    name: data.name,
    formalDesignations: data.formalDesignations ?? [],
    displayColor: data.displayColor,
    status: data.status as FieldStatus,
    boundary: data.boundary
      ? ({ type: 'Polygon', coordinates: JSON.parse(data.boundary.coordinates) } as GeoPolygon)
      : null,
    boundarySource: data.boundarySource as BoundarySource | null,
    areaHectares: data.areaHectares,
    centroid: data.centroid as GeoPoint | null,
    cadastralParcelIds: (data.cadastralParcelIds ?? []).map(createCadastralParcelId),
    soilCategory: data.soilCategory as SoilCategory | null,
    lpisParcelId: data.lpisParcelId ? createLpisParcelId(data.lpisParcelId) : null,
    currentCropRotationEntryId: data.currentCropRotationEntryId
      ? createCropRotationEntryId(data.currentCropRotationEntryId)
      : null,
    currentCropName: data.currentCropName,
    currentCropVariety: data.currentCropVariety,
    previousCropName: data.previousCropName,
    createdAt: data.createdAt as Timestamp,
    updatedAt: data.updatedAt as Timestamp,
    createdBy: data.createdBy,
  };
  return Field.reconstitute(createFieldId(id), props);
}

// ---------------------------------------------------------------------------
// Repository implementation
// ---------------------------------------------------------------------------

export class FirestoreFieldRepository implements FieldRepository {
  constructor(
    private readonly db: Firestore,
    private readonly accountId: AccountId,
  ) {}

  async findById(id: FieldId): Promise<Field | null> {
    const snap = await fieldDoc(this.db, this.accountId, id).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as FieldDocument);
  }

  async save(field: Field): Promise<void> {
    const ref = fieldDoc(this.db, this.accountId, field.id);
    await ref.set(toDocument(field), { merge: true });
  }

  async delete(id: FieldId): Promise<void> {
    await fieldDoc(this.db, this.accountId, id).delete();
  }

  async findByFarmId(farmId: FarmId): Promise<Field[]> {
    const snap = await fieldsCol(this.db, this.accountId)
      .where('farmId', '==', farmId as string)
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as FieldDocument));
  }

  async findByAccountId(accountId: AccountId): Promise<Field[]> {
    const snap = await fieldsCol(this.db, accountId).get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as FieldDocument));
  }

  async countByFarmId(farmId: FarmId): Promise<number> {
    const snap = await fieldsCol(this.db, this.accountId)
      .where('farmId', '==', farmId as string)
      .count()
      .get();
    return snap.data().count;
  }

  async countByAccountId(accountId: AccountId): Promise<number> {
    const snap = await fieldsCol(this.db, accountId).count().get();
    return snap.data().count;
  }

  async totalAreaByAccountId(accountId: AccountId): Promise<number> {
    const snap = await fieldsCol(this.db, accountId)
      .where('status', '==', 'active')
      .select('areaHectares')
      .get();
    return snap.docs.reduce(
      (sum, d) => sum + ((d.data() as { areaHectares: number }).areaHectares ?? 0),
      0,
    );
  }

  async findByLocation(
    latitude: number,
    longitude: number,
    radiusKm: number = 10
  ): Promise<Field[]> {
    const centerHash = geohash.encode(latitude, longitude, 6);
    const neighbors = geohash.neighbors(centerHash);
    const searchHashes = [centerHash, ...neighbors];

    const results: Field[] = [];

    for (let i = 0; i < searchHashes.length; i += 10) {
      const batch = searchHashes.slice(i, i + 10);
      const snap = await fieldsCol(this.db, this.accountId)
        .where('geohashPrecision6', 'in', batch)
        .where('status', '==', 'active')
        .get();

      results.push(...snap.docs.map((d) => toDomain(d.id, d.data() as FieldDocument)));
    }

    return results.filter((f) => {
      if (!f.centroid) return false;
      const dist = haversineKm(
        latitude,
        longitude,
        f.centroid.latitude,
        f.centroid.longitude,
      );
      return dist <= radiusKm;
    });
  }
}

function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
