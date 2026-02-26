import type { Firestore } from 'firebase-admin/firestore';
import type { AccountId, PlanId } from '@meteotrack/shared-kernel';

export function fertilizationPlansCol(db: Firestore, accountId: AccountId) {
  return db.collection(`accounts/${accountId as string}/fertilization_plans`);
}

export function fertilizationPlanDoc(db: Firestore, accountId: AccountId, planId: PlanId) {
  return fertilizationPlansCol(db, accountId).doc(planId as string);
}
