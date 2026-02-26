import { getFirestore } from 'firebase-admin/firestore';
import { getApps, initializeApp } from 'firebase-admin/app';

if (getApps().length === 0) {
  initializeApp();
}

export const db = getFirestore();

export interface FieldData {
  farmId: string;
  accountId: string;
  name: string;
  areaHectares: number;
  status: string;
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
}

export const TRIGGER_CONFIG = {
  document: 'accounts/{accountId}/fields/{fieldId}',
  region: 'europe-west1' as const,
};
