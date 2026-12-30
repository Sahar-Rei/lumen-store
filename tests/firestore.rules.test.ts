/**
 * Security rules tests. Needs Java for the Firestore emulator:
 *   npm run test:rules
 */
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  setLogLevel,
  updateDoc,
  where,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const ADMIN_EMAIL = 'mrsahargames0@gmail.com';
let env: RulesTestEnvironment;

const as = (uid: string, email: string, verified = true) =>
  env.authenticatedContext(uid, { email, email_verified: verified }).firestore();

const admin = () => as('admin', ADMIN_EMAIL);
const alice = () => as('alice', 'alice@example.com');
const sam = () => as('sam', 'sam@example.com');
const sue = () => as('sue', 'sue@example.com');

const profile = (email: string, role: string) => ({
  email,
  displayName: 'Test',
  photoURL: '',
  role,
  createdAt: serverTimestamp(),
});

const listing = (sellerId: string, origin = 'seller') => ({
  title: 'Ceramic mug',
  price: 12.5,
  category: 'kitchen',
  stock: 4,
  description: 'A sturdy ceramic mug.',
  imageUrl: 'https://example.com/mug.png',
  sellerId,
  origin,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

const order = (buyerId: string) => ({
  buyerId,
  items: [{ productId: 'p1', title: 'Mug', price: 12.5, quantity: 1, imageUrl: '' }],
  total: 12.5,
  currency: 'USD',
  status: 'PAID_DEMO',
  shipping: {
    fullName: 'Alice Doe',
    email: 'alice@example.com',
    address: '1 Main Street',
    city: 'Springfield',
    postalCode: '12345',
    country: 'USA',
  },
  paymentMethod: 'demo_card',
  createdAt: serverTimestamp(),
});

beforeAll(async () => {
  setLogLevel('silent');
  env = await initializeTestEnvironment({
    projectId: 'demo-lumen',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

afterAll(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'users/alice'), profile('alice@example.com', 'client'));
    await setDoc(doc(db, 'users/sam'), profile('sam@example.com', 'seller'));
    await setDoc(doc(db, 'users/sue'), profile('sue@example.com', 'seller'));
    await setDoc(doc(db, 'sellerProducts/sams-mug'), listing('sam'));
    await setDoc(doc(db, 'orders/alices-order'), order('alice'));
  });
});

describe('users', () => {
  it('lets a new account register only as client', async () => {
    const bob = as('bob', 'bob@example.com');
    await assertFails(setDoc(doc(bob, 'users/bob'), profile('bob@example.com', 'seller')));
    await assertFails(setDoc(doc(bob, 'users/bob'), profile('bob@example.com', 'admin')));
    await assertSucceeds(setDoc(doc(bob, 'users/bob'), profile('bob@example.com', 'client')));
  });

  it('gives admin only to the verified admin email', async () => {
    const impostor = as('x', ADMIN_EMAIL, false);
    await assertFails(setDoc(doc(impostor, 'users/x'), profile(ADMIN_EMAIL, 'admin')));
    await assertSucceeds(setDoc(doc(admin(), 'users/admin'), profile(ADMIN_EMAIL, 'admin')));
  });

  it('blocks self-escalation', async () => {
    await assertFails(updateDoc(doc(alice(), 'users/alice'), { role: 'seller' }));
    await assertFails(updateDoc(doc(alice(), 'users/alice'), { role: 'admin' }));
    await assertFails(deleteDoc(doc(alice(), 'users/alice')));
    await assertSucceeds(updateDoc(doc(alice(), 'users/alice'), { displayName: 'Alice' }));
  });

  it('lets only the admin upgrade a client to seller', async () => {
    await assertFails(updateDoc(doc(sam(), 'users/alice'), { role: 'seller' }));
    await assertFails(updateDoc(doc(admin(), 'users/alice'), { role: 'admin' }));
    await assertSucceeds(updateDoc(doc(admin(), 'users/alice'), { role: 'seller' }));
    await assertFails(updateDoc(doc(admin(), 'users/alice'), { role: 'client' }));
  });

  it('keeps the directory private', async () => {
    await assertFails(getDocs(collection(alice(), 'users')));
    await assertFails(getDoc(doc(alice(), 'users/sam')));
    await assertSucceeds(getDocs(collection(admin(), 'users')));
  });
});

describe('productOverrides', () => {
  const override = { hidden: false, price: 9.99, updatedAt: serverTimestamp() };

  it('is public to read and admin-only to write', async () => {
    const guest = env.unauthenticatedContext().firestore();
    await assertSucceeds(getDocs(collection(guest, 'productOverrides')));
    await assertFails(
      setDoc(doc(sam(), 'productOverrides/dummyjson_1'), { ...override, updatedBy: 'sam' }),
    );
    await assertSucceeds(
      setDoc(doc(admin(), 'productOverrides/dummyjson_1'), { ...override, updatedBy: 'admin' }),
    );
    await assertFails(deleteDoc(doc(sam(), 'productOverrides/dummyjson_1')));
    await assertSucceeds(deleteDoc(doc(admin(), 'productOverrides/dummyjson_1')));
  });
});

describe('sellerProducts', () => {
  it('lets sellers create only under their own uid', async () => {
    await assertFails(setDoc(doc(alice(), 'sellerProducts/a'), listing('alice')));
    await assertFails(setDoc(doc(sam(), 'sellerProducts/b'), listing('sue')));
    await assertFails(setDoc(doc(sam(), 'sellerProducts/c'), listing('sam', 'store')));
    await assertSucceeds(setDoc(doc(sam(), 'sellerProducts/d'), listing('sam')));
    await assertSucceeds(setDoc(doc(admin(), 'sellerProducts/e'), listing('admin', 'store')));
  });

  it('limits update and delete to the owner', async () => {
    const patch = { price: 15, updatedAt: serverTimestamp() };
    await assertFails(updateDoc(doc(sue(), 'sellerProducts/sams-mug'), patch));
    await assertFails(updateDoc(doc(admin(), 'sellerProducts/sams-mug'), patch));
    await assertFails(deleteDoc(doc(sue(), 'sellerProducts/sams-mug')));
    await assertFails(updateDoc(doc(sam(), 'sellerProducts/sams-mug'), { ...patch, sellerId: 'sue' }));
    await assertSucceeds(updateDoc(doc(sam(), 'sellerProducts/sams-mug'), patch));
    await assertSucceeds(deleteDoc(doc(sam(), 'sellerProducts/sams-mug')));
  });

  it('validates fields', async () => {
    const bad = [
      { price: -1 },
      { stock: 1.5 },
      { imageUrl: 'javascript:alert(1)' },
      { extra: true },
    ];
    for (const patch of bad) {
      await assertFails(setDoc(doc(sam(), 'sellerProducts/bad'), { ...listing('sam'), ...patch }));
    }
  });
});

describe('orders', () => {
  it('lets a buyer create and read only their own orders', async () => {
    await assertSucceeds(setDoc(doc(alice(), 'orders/o2'), order('alice')));
    await assertFails(setDoc(doc(alice(), 'orders/o3'), order('sam')));
    await assertFails(getDoc(doc(sam(), 'orders/alices-order')));
    await assertFails(getDocs(collection(alice(), 'orders')));
    await assertSucceeds(
      getDocs(query(collection(alice(), 'orders'), where('buyerId', '==', 'alice'))),
    );
    // Checkout probes its own new id before writing.
    await assertSucceeds(getDoc(doc(alice(), 'orders/not-there-yet')));
  });

  it('rejects other statuses and any later change', async () => {
    await assertFails(setDoc(doc(alice(), 'orders/o4'), { ...order('alice'), status: 'PAID' }));
    await assertFails(updateDoc(doc(alice(), 'orders/alices-order'), { total: 1 }));
    await assertFails(deleteDoc(doc(admin(), 'orders/alices-order')));
  });
});
