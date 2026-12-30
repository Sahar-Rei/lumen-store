import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, connectAuthEmulator, getAuth, setPersistence } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { firebaseConfig, useEmulators } from '../app/env';

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

// Set once at startup, not inside the click handler: awaiting anything before
// signInWithPopup can make browsers treat the popup as unsolicited and block it.
setPersistence(auth, browserLocalPersistence).catch((error: unknown) => {
  console.warn('Could not enable persistent sign-in', error);
});
