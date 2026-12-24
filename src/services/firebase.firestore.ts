/**
 * Shared Firestore instance — initialised once, reused everywhere.
 */
import { getFirestore, initializeFirestore, type Firestore } from 'firebase/firestore';
import { getApps, getApp, initializeApp } from 'firebase/app';
import { getFirebaseConfig, isFirebaseConfigured } from './firebaseConfig';

let firestoreInstance: Firestore | null = null;

export function getFirebaseApp() {
  const firebaseConfig = getFirebaseConfig();
  if (!isFirebaseConfigured(firebaseConfig)) {
    throw new Error('Firebase is not configured.');
  }
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

export function getDb(): Firestore {
  if (firestoreInstance) {
    return firestoreInstance;
  }

  const app = getFirebaseApp();
  try {
    firestoreInstance = initializeFirestore(app, { ignoreUndefinedProperties: true });
  } catch {
    firestoreInstance = getFirestore(app);
  }
  return firestoreInstance;
}
