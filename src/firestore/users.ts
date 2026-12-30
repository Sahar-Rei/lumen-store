import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  type DocumentData,
} from 'firebase/firestore';
import { z } from 'zod';
import { isAdminIdentity, ROLES } from '../rbac/roles';
import { db } from './firebase';

const userSchema = z.object({
  email: z.string(),
  displayName: z.string(),
  photoURL: z.string(),
  role: z.enum(ROLES),
  createdAt: z.instanceof(Timestamp).nullish(),
});

export interface UserRecord {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: (typeof ROLES)[number];
  createdAt: Date | null;
}

function parseUser(uid: string, data: DocumentData | undefined): UserRecord | null {
  const parsed = userSchema.safeParse(data);
  if (!parsed.success) return null;
  return { uid, ...parsed.data, createdAt: parsed.data.createdAt?.toDate() ?? null };
}

/** Creates users/{uid} on first sign-in and keeps profile fields in sync afterwards. */
export async function ensureUserDocument(user: User): Promise<void> {
  const ref = doc(db, 'users', user.uid);
  const profile = {
    email: user.email ?? '',
    displayName: (user.displayName ?? '').slice(0, 200),
    photoURL: (user.photoURL ?? '').slice(0, 2000),
  };
  const isAdmin = isAdminIdentity(user);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref);

    if (!snapshot.exists()) {
      transaction.set(ref, {
        ...profile,
        role: isAdmin ? 'admin' : 'client',
        createdAt: serverTimestamp(),
      });
      return;
    }

    const current = snapshot.data();
    const changes: Record<string, string> = {};
    for (const [key, value] of Object.entries(profile)) {
      if (current[key] !== value) changes[key] = value;
    }
    if (isAdmin && current.role !== 'admin') changes.role = 'admin';
    if (Object.keys(changes).length > 0) transaction.update(ref, changes);
  });
}

export function watchUser(
  uid: string,
  onData: (record: UserRecord | null) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => onData(parseUser(snapshot.id, snapshot.data())),
    onError,
  );
}

/** Admin only: security rules reject this listener for everyone else. */
export function watchAllUsers(
  onData: (records: UserRecord[]) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    collection(db, 'users'),
    (snapshot) => {
      onData(
        snapshot.docs
          .map((entry) => parseUser(entry.id, entry.data()))
          .filter((record): record is UserRecord => record !== null),
      );
    },
    onError,
  );
}

export async function promoteToSeller(uid: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { role: 'seller' });
}
