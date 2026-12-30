import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { z } from 'zod';
import type { Listing, ListingOrigin, ProductOverride } from '../api/types';
import { db } from './firebase';
import type { ListingInput } from './listingSchema';

const overrideSchema = z.object({
  title: z.string().optional(),
  price: z.number().positive().optional(),
  stock: z.number().int().nonnegative().optional(),
  hidden: z.boolean(),
});

const listingDocSchema = z.object({
  title: z.string(),
  price: z.number().positive(),
  category: z.string(),
  stock: z.number().int().nonnegative(),
  description: z.string(),
  imageUrl: z.string(),
  sellerId: z.string(),
  origin: z.enum(['seller', 'store']),
  createdAt: z.instanceof(Timestamp).nullish(),
});

export function watchOverrides(
  onData: (overrides: Map<string, ProductOverride>) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    collection(db, 'productOverrides'),
    (snapshot) => {
      const overrides = new Map<string, ProductOverride>();
      for (const entry of snapshot.docs) {
        const parsed = overrideSchema.safeParse(entry.data());
        if (parsed.success) overrides.set(entry.id, parsed.data);
      }
      onData(overrides);
    },
    onError,
  );
}

export function watchListings(onData: (listings: Listing[]) => void, onError: (error: Error) => void) {
  return onSnapshot(
    collection(db, 'sellerProducts'),
    (snapshot) => {
      const listings: Listing[] = [];
      for (const entry of snapshot.docs) {
        // "estimate" fills in createdAt while a local write is still pending.
        const parsed = listingDocSchema.safeParse(entry.data({ serverTimestamps: 'estimate' }));
        if (!parsed.success) continue;
        listings.push({ id: entry.id, ...parsed.data, createdAt: parsed.data.createdAt?.toDate() ?? null });
      }
      onData(listings);
    },
    onError,
  );
}

export async function saveOverride(productId: string, override: ProductOverride, adminUid: string) {
  // No merge: fields reverted to the API value must disappear from the document.
  await setDoc(doc(db, 'productOverrides', productId), {
    ...override,
    updatedAt: serverTimestamp(),
    updatedBy: adminUid,
  });
}

export async function revertOverride(productId: string) {
  await deleteDoc(doc(db, 'productOverrides', productId));
}

export async function createListing(input: ListingInput, sellerId: string, origin: ListingOrigin) {
  await addDoc(collection(db, 'sellerProducts'), {
    ...input,
    sellerId,
    origin,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

function assertOwner(listing: Listing, currentUid: string) {
  // Fails fast in the client; firestore.rules enforces the same check on the server.
  if (listing.sellerId !== currentUid) throw new Error('You can only change your own listings.');
}

export async function updateListing(listing: Listing, input: ListingInput, currentUid: string) {
  assertOwner(listing, currentUid);
  await updateDoc(doc(db, 'sellerProducts', listing.id), { ...input, updatedAt: serverTimestamp() });
}

export async function deleteListing(listing: Listing, currentUid: string) {
  assertOwner(listing, currentUid);
  await deleteDoc(doc(db, 'sellerProducts', listing.id));
}
