import { useCallback, useRef, useState } from 'react';
import { createOrder, createOrderId, type Order, type OrderItem } from '../firestore/orders';
import { calculateTotal } from './money';
import { simulateCharge } from './processor';
import type { CheckoutInput } from './schema';

export type CheckoutState =
  | { status: 'idle'; error?: string }
  | { status: 'processing' }
  | { status: 'succeeded'; order: Order }
  | { status: 'declined'; reason: string };

interface SubmitArgs {
  buyerId: string;
  items: OrderItem[];
  input: CheckoutInput;
  forceDecline: boolean;
  onPaid: () => void;
}

/** idle → processing → succeeded | declined. A failed order write returns to idle. */
export function useCheckout() {
  const [state, setState] = useState<CheckoutState>({ status: 'idle' });
  // A ref updates synchronously, so two clicks in the same frame can't both pass.
  const inFlight = useRef(false);
  const attempt = useRef<{ key: string; orderId: string } | null>(null);

  const submit = useCallback(async ({ buyerId, items, input, forceDecline, onPaid }: SubmitArgs) => {
    if (inFlight.current || items.length === 0) return;
    inFlight.current = true;
    setState({ status: 'processing' });

    try {
      const total = calculateTotal(items);
      const charge = await simulateCharge({ amount: total, method: input.paymentMethod, forceDecline });
      if (charge.status === 'declined') {
        setState({ status: 'declined', reason: charge.reason });
        return;
      }

      // The same purchase retried reuses its order id; a changed one gets a new id.
      const key = JSON.stringify([buyerId, items, input]);
      if (attempt.current?.key !== key) attempt.current = { key, orderId: createOrderId() };

      const order = await createOrder(attempt.current.orderId, {
        buyerId,
        items,
        total,
        shipping: input.shipping,
        paymentMethod: input.paymentMethod,
      });
      attempt.current = null;
      setState({ status: 'succeeded', order });
      onPaid();
    } catch (error) {
      console.error('Could not save order', error);
      setState({
        status: 'idle',
        error: "Your demo payment went through but we couldn't save the order. Your cart is intact — try again.",
      });
    } finally {
      inFlight.current = false;
    }
  }, []);

  const reset = useCallback(() => setState({ status: 'idle' }), []);

  return { state, submit, reset };
}
