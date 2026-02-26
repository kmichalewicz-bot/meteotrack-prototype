import type { Firestore } from 'firebase-admin/firestore';
import type { AccountId, PlanId, FarmId, FieldId } from '@meteotrack/shared-kernel';
import type { FertilizationPlanRepository, FertilizationPlanData } from '../../domain/ports/driven/FertilizationPlanRepository';
import { fertilizationPlansCol, fertilizationPlanDoc } from './collections';

export class FirestorePlanRepository implements FertilizationPlanRepository {
  constructor(private readonly db: Firestore) {}

  async save(accountId: AccountId, plan: FertilizationPlanData): Promise<void> {
    const docRef = fertilizationPlanDoc(this.db, accountId, plan.id as unknown as PlanId);
    await docRef.set(plan, { merge: true });
  }

  async findById(accountId: AccountId, planId: PlanId): Promise<FertilizationPlanData | null> {
    const doc = await fertilizationPlanDoc(this.db, accountId, planId).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() } as FertilizationPlanData;
  }

  async findByFieldId(accountId: AccountId, fieldId: FieldId): Promise<FertilizationPlanData[]> {
    const snap = await fertilizationPlansCol(this.db, accountId)
      .where('fieldId', '==', fieldId as string)
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FertilizationPlanData));
  }

  async findByFarmId(accountId: AccountId, farmId: FarmId): Promise<FertilizationPlanData[]> {
    const snap = await fertilizationPlansCol(this.db, accountId)
      .where('farmId', '==', farmId as string)
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FertilizationPlanData));
  }

  async listByAccount(
    accountId: AccountId,
    filters?: { season?: string; fieldId?: string; farmId?: string },
  ): Promise<FertilizationPlanData[]> {
    let query: FirebaseFirestore.Query = fertilizationPlansCol(this.db, accountId)
      .orderBy('createdAt', 'desc');

    if (filters?.season) query = query.where('season', '==', filters.season);
    if (filters?.fieldId) query = query.where('fieldId', '==', filters.fieldId);
    if (filters?.farmId) query = query.where('farmId', '==', filters.farmId);

    const snap = await query.get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FertilizationPlanData));
  }

  async delete(accountId: AccountId, planId: PlanId): Promise<void> {
    await fertilizationPlanDoc(this.db, accountId, planId).delete();
  }
}
