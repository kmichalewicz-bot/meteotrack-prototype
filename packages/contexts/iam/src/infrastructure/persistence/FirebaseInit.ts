import * as admin from 'firebase-admin';

let initialized = false;

function ensureInitialized(): admin.app.App {
  if (!initialized) {
    if (admin.apps.length === 0) {
      admin.initializeApp();
    }
    initialized = true;
  }
  return admin.app();
}

export function getFirestore(): admin.firestore.Firestore {
  ensureInitialized();
  return admin.firestore();
}

export function getAuth(): admin.auth.Auth {
  ensureInitialized();
  return admin.auth();
}
