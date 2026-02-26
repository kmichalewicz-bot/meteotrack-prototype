import type { Firestore } from 'firebase-admin/firestore';
import type { FarmId, AccountId, Timestamp } from '@meteotrack/shared-kernel';
import { createFarmId, createAccountId } from '@meteotrack/shared-kernel';
import { Farm } from '../../domain/entities/Farm';
import type { FarmProps, FarmStatus } from '../../domain/entities/Farm';
import type { BillingProfileProps } from '../../domain/value-objects/BillingProfile';
import type { FarmRepository } from '../../domain/ports/driven/FarmRepository';
import { farmsCol, farmDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore ↔ Domain mapping
// ---------------------------------------------------------------------------

interface FarmDocument {
  accountId: string;
  name: string;
  producerCode: string | null;
  billingProfile: BillingProfileProps | null;
  totalAreaHectares: number;
  fieldCount: number;
  status: string;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
}

function toDocument(farm: Farm): FarmDocument {
  return {
    accountId: farm.accountId as string,
    name: farm.name,
    producerCode: farm.producerCode,
    billingProfile: farm.billingProfile,
    totalAreaHectares: farm.totalAreaHectares,
    fieldCount: farm.fieldCount,
    status: farm.status,
    createdAt: farm.createdAt as { seconds: number; nanoseconds: number },
    updatedAt: farm.updatedAt as { seconds: number; nanoseconds: number },
  };
}

function toDomain(id: string, data: FarmDocument): Farm {
  const props: FarmProps = {
    accountId: createAccountId(data.accountId),
    name: data.name,
    producerCode: data.producerCode,
    billingProfile: data.billingProfile ?? null,
    totalAreaHectares: data.totalAreaHectares ?? 0,
    fieldCount: data.fieldCount ?? 0,
    status: data.status as FarmStatus,
    createdAt: data.createdAt as Timestamp,
    updatedAt: data.updatedAt as Timestamp,
  };
  return Farm.reconstitute(createFarmId(id), props);
}

// ---------------------------------------------------------------------------
// Repository implementation
// ---------------------------------------------------------------------------

export class FirestoreFarmRepository implements FarmRepository {
  constructor(
    private readonly db: Firestore,
    private readonly accountId: AccountId,
  ) {}

  async findById(id: FarmId): Promise<Farm | null> {
    const snap = await farmDoc(this.db, this.accountId, id).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as FarmDocument);
  }

  async save(farm: Farm): Promise<void> {
    const ref = farmDoc(this.db, this.accountId, farm.id);
    await ref.set(toDocument(farm), { merge: true });
  }

  async delete(id: FarmId): Promise<void> {
    await farmDoc(this.db, this.accountId, id).delete();
  }

  async findByAccountId(accountId: AccountId): Promise<Farm[]> {
    const snap = await farmsCol(this.db, accountId)
      .where('status', '==', 'active')
      .orderBy('name')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as FarmDocument));
  }

  async findByProducerCode(producerCode: string): Promise<Farm | null> {
    const snap = await farmsCol(this.db, this.accountId)
      .where('producerCode', '==', producerCode)
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return toDomain(doc.id, doc.data() as FarmDocument);
  }
}
