import { describe, expect, it } from 'vitest';
import { resolveCartLines } from '../app/cart/cartLines';
import { listingSchema } from '../firestore/listingSchema';
import { calculateTotal } from '../payments/money';
import { checkoutSchema } from '../payments/schema';
import { effectiveRole } from '../rbac/roles';
import { buildOverride, mergeCatalog } from './mergeCatalog';
import type { ApiProduct, Listing, ProductOverride } from './types';

const mug: ApiProduct = {
  id: 'dummyjson_1',
  title: 'Mug',
  price: 10,
  category: 'kitchen',
  stock: 3,
  description: 'A mug',
  imageUrl: '',
};

const listing: Listing = {
  ...mug,
  id: 'abc',
  title: 'Lamp',
  sellerId: 's1',
  origin: 'seller',
  createdAt: new Date(),
};

describe('mergeCatalog', () => {
  it('applies overrides and keeps untouched API fields', () => {
    const overrides = new Map<string, ProductOverride>([[mug.id, { price: 8, hidden: false }]]);
    const [first, second] = mergeCatalog([mug], overrides, [listing]);
    expect(first).toMatchObject({ title: 'Lamp', source: 'seller' });
    expect(second).toMatchObject({ title: 'Mug', price: 8, stock: 3, source: 'api', edited: true });
  });

  it('marks hidden items without calling them edited', () => {
    const overrides = new Map([[mug.id, { hidden: true }]]);
    expect(mergeCatalog([mug], overrides, [])[0]).toMatchObject({ hidden: true, edited: false });
  });

  it('stores only real differences', () => {
    const same = { title: 'Mug', price: 10, stock: 3, visible: true };
    expect(buildOverride(mug, same)).toBeNull();
    expect(buildOverride(mug, { ...same, stock: 9 })).toEqual({ stock: 9, hidden: false });
    expect(buildOverride(mug, { ...same, visible: false })).toEqual({ hidden: true });
  });
});

describe('cart and money', () => {
  it('clamps quantities to stock and flags missing items', () => {
    const products = mergeCatalog([mug], new Map(), []);
    const lines = resolveCartLines(
      [
        { productId: mug.id, quantity: 10 },
        { productId: 'gone', quantity: 1 },
      ],
      products,
    );
    expect(lines[0]).toMatchObject({ quantity: 3, available: true });
    expect(lines[1]).toMatchObject({ quantity: 0, available: false });
  });

  it('sums without floating-point drift', () => {
    expect(calculateTotal([{ price: 0.1, quantity: 1 }, { price: 0.2, quantity: 1 }])).toBe(0.3);
  });
});

describe('validation and roles', () => {
  it('rejects non-https images and normalises categories', () => {
    const input = {
      title: 'Lamp',
      price: '19.99',
      stock: '2',
      category: 'Home Decor',
      description: 'A very nice lamp.',
      imageUrl: 'https://example.com/a.png',
    };
    expect(listingSchema.parse(input)).toMatchObject({ price: 19.99, stock: 2, category: 'home-decor' });
    expect(listingSchema.safeParse({ ...input, imageUrl: 'http://example.com/a.png' }).success).toBe(false);
    expect(listingSchema.safeParse({ ...input, price: '' }).success).toBe(false);
  });

  it('rejects an incomplete checkout', () => {
    expect(checkoutSchema.safeParse({ shipping: {}, paymentMethod: 'cash' }).success).toBe(false);
  });

  it('derives admin from the verified email only', () => {
    const user = { email: 'x@example.com', emailVerified: true };
    expect(effectiveRole(user, 'admin')).toBe('client');
    expect(effectiveRole({ email: 'mrsahargames0@gmail.com', emailVerified: true }, 'client')).toBe('admin');
    expect(effectiveRole({ email: 'mrsahargames0@gmail.com', emailVerified: false }, null)).toBe('client');
  });
});
