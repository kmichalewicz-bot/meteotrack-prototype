import { initializeApp, getApps, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

let app: App | null = null;
let db: Firestore | null = null;

function getDb(gcpProject: string): Firestore {
  if (db) return db;

  if (getApps().length === 0) {
    app = initializeApp({ projectId: gcpProject });
  } else {
    app = getApps()[0];
  }

  db = getFirestore(app);
  return db;
}

export async function publishEvent(
  gcpProject: string,
  event: Record<string, unknown>,
): Promise<void> {
  const firestore = getDb(gcpProject);

  await firestore.collection('domain_events').add({
    ...event,
    _context: 'communication',
    _publishedAt: new Date().toISOString(),
  });
}
