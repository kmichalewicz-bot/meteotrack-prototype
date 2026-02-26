import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, type Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const USE_EMULATORS = process.env.NEXT_PUBLIC_USE_EMULATORS === 'true';

let _app: FirebaseApp | null = null;
let _auth: Auth | null = null;
let _db: Firestore | null = null;
let _emulatorsConnected = false;

function getApp(): FirebaseApp {
  if (!_app) {
    _app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  }
  return _app;
}

function connectEmulators(authInst: Auth, dbInst: Firestore) {
  if (_emulatorsConnected || !USE_EMULATORS) return;
  _emulatorsConnected = true;
  try {
    connectAuthEmulator(authInst, 'http://localhost:9099', { disableWarnings: true });
    connectFirestoreEmulator(dbInst, 'localhost', 8080);
  } catch {
    // Already connected — ignore
  }
}

/** Lazy-initialized Firebase Auth instance. Safe for static export builds. */
const auth: Auth = new Proxy({} as Auth, {
  get(_target, prop) {
    if (!_auth) {
      _auth = getAuth(getApp());
      if (!_db) _db = getFirestore(getApp());
      connectEmulators(_auth, _db);
    }
    return Reflect.get(_auth, prop);
  },
});

/** Lazy-initialized Firestore instance. Safe for static export builds. */
const db: Firestore = new Proxy({} as Firestore, {
  get(_target, prop) {
    if (!_db) {
      _db = getFirestore(getApp());
      if (!_auth) _auth = getAuth(getApp());
      connectEmulators(_auth, _db);
    }
    return Reflect.get(_db, prop);
  },
});

const app = new Proxy({} as FirebaseApp, {
  get(_target, prop) {
    return Reflect.get(getApp(), prop);
  },
});

export { app, auth, db };
