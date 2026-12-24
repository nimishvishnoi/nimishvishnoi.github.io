/**
 * Shared Firestore instance — initialised once, reused everywhere.
 */
import { getFirestore, initializeFirestore, type Firestore } from 'firebase/firestore';
import { getFirebaseApp } from './firebaseApp';

let firestoreInstance: Firestore | null = null;
export { getFirebaseApp } from './firebaseApp';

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
