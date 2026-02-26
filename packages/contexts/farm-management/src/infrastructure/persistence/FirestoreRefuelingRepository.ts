import type { Firestore, Query } from 'firebase-admin/firestore';
import type {
  RefuelingId,
  StorageLocationId,
  FarmId,
  AccountId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import {
  createRefuelingId,
  createStorageLocationId,
  createFarmId,
} from '@meteotrack/shared-kernel';
import { Refueling } from '../../domain/entities/Refueling';
import type { RefuelingProps, MeterUnit } from '../../domain/entities/Refueling';
import type { RefuelingRepository } from '../../domain/ports/driven/RefuelingRepository';
import { refuelingsCol, refuelingDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore <-> Domain mapping
// ---------------------------------------------------------------------------

interface RefuelingDocument {
  tankId: string;
  equipmentId: string;
  equipmentName: string;
  farmId: string;
  quantity: number;
  meterReading: number | null;
  meterUnit: string | null;
  costPerLiter: number | null;
  totalCost: number | null;
  createdAt: { seconds: number; nanoseconds: number };
  createdBy: string;
}

function toDocument(r: Refueling): RefuelingDocument {
  return {
    tankId: r.tankId as string,
    equipmentId: r.equipmentId,
    equipmentName: r.equipmentName,
    farmId: r.farmId as string,
    quantity: r.quantity,
    meterReading: r.meterReading,
    meterUnit: r.meterUnit,
    costPerLiter: r.costPerLiter,
    totalCost: r.totalCost,
    createdAt: r.createdAt as { seconds: number; nanoseconds: number },
    createdBy: r.createdBy,
  };
}

function toDomain(id: string, data: RefuelingDocument): Refueling {
  const props: RefuelingProps = {
    tankId: createStorageLocationId(data.tankId),
    equipmentId: data.equipmentId,
    equipmentName: data.equipmentName,
    farmId: createFarmId(data.farmId),
    quantity: data.quantity,
    meterReading: data.meterReading ?? null,
    meterUnit: (data.meterUnit as MeterUnit) ?? null,
    costPerLiter: data.costPerLiter ?? null,
    totalCost: data.totalCost ?? null,
    createdAt: data.createdAt as Timestamp,
    createdBy: data.createdBy,
  };
  return Refueling.reconstitute(createRefuelingId(id), props);
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestoreRefuelingRepository implements RefuelingRepository {
  constructor(
    private readonly db: Firestore,
    private readonly accountId: AccountId,
    private readonly farmId: FarmId,
  ) {}

  async findById(id: RefuelingId): Promise<Refueling | null> {
    const snap = await refuelingDoc(this.db, this.accountId, this.farmId, id as string).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as RefuelingDocument);
  }

  async save(refueling: Refueling): Promise<void> {
    const ref = refuelingDoc(this.db, this.accountId, this.farmId, refueling.id as string);
    await ref.set(toDocument(refueling), { merge: true });
  }

  async delete(id: RefuelingId): Promise<void> {
    await refuelingDoc(this.db, this.accountId, this.farmId, id as string).delete();
  }

  async findByFarmId(
    farmId: FarmId,
    options?: { limit?: number; tankId?: string },
  ): Promise<Refueling[]> {
    let query: Query = refuelingsCol(this.db, this.accountId, farmId)
      .orderBy('createdAt', 'desc');

    if (options?.tankId) {
      query = query.where('tankId', '==', options.tankId);
    }
    if (options?.limit) {
      query = query.limit(options.limit);
    }

    const snap = await query.get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as RefuelingDocument));
  }
}
