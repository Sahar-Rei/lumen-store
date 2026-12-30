import {
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
} from 'firebase/firestore';
import { z } from 'zod';
import { PAYMENT_METHODS, shippingSchema, type PaymentMethodId, type Shipping } from '../payments/schema';
import { db } from './firebase';

export const MAX_ORDER_LINES = 50;

const itemSchema = z.object({
  productId: z.string(),
  title: z.string(),
  price: z.number(),
  quantity: z.number().int().positive(),
  imageUrl: z.string(),
});

const orderDocSchema = z.object({
  buyerId: z.string(),
  items: z.array(itemSchema),
  total: z.number(),
  currency: z.literal('USD'),
  status: z.literal('PAID_DEMO'),
  shipping: shippingSchema,
  paymentMethod: z.enum(PAYMENT_METHODS.map((method) => method.id)),
  createdAt: z.instanceof(Timestamp),
});

export type OrderItem = z.infer<typeof itemSchema>;

export interface Order {
  id: string;
  buyerId: string;
  items: OrderItem[];
  total: number;
  status: 'PAID_DEMO';
  shipping: Shipping;
  paymentMethod: PaymentMethodId;
  createdAt: Date;
}

export interface NewOrder {
  buyerId: string;
  items: OrderItem[];
  total: number;
  shipping: Shipping;
  paymentMethod: PaymentMethodId;
}

export const createOrderId = () => doc(collection(db, 'orders')).id;

/**
 * Idempotent: retrying with the same id never creates a second order.
 * A transaction also fails fast when offline instead of queueing silently.
 */
export async function createOrder(orderId: string, order: NewOrder): Promise<Order> {
  const ref = doc(db, 'orders', orderId);
  await runTransaction(db, async (transaction) => {
    const existing = await transaction.get(ref);
    if (existing.exists()) return;
    transaction.set(ref, {
      ...order,
      currency: 'USD',
      status: 'PAID_DEMO',
      createdAt: serverTimestamp(),
    });
  });
  return { id: orderId, ...order, status: 'PAID_DEMO', createdAt: new Date() };
}

export function watchOrders(
  buyerId: string,
  onData: (orders: Order[]) => void,
  onError: (error: Error) => void,
) {
  // Sorted client-side so no composite index is needed.
  return onSnapshot(
    query(collection(db, 'orders'), where('buyerId', '==', buyerId)),
    (snapshot) => {
      const orders: Order[] = [];
      for (const entry of snapshot.docs) {
        const parsed = orderDocSchema.safeParse(entry.data({ serverTimestamps: 'estimate' }));
        if (parsed.success) {
          const { currency: _currency, createdAt, ...rest } = parsed.data;
          orders.push({ id: entry.id, ...rest, createdAt: createdAt.toDate() });
        }
      }
      onData(orders.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()));
    },
    onError,
  );
}
