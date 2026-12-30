import { CircleCheck, Printer } from 'lucide-react';
import type { Order } from '../firestore/orders';
import { formatPrice } from '../payments/money';
import { PAYMENT_METHODS } from '../payments/schema';
import { Button } from './Button';
import { DemoBanner } from './DemoBanner';
import { formatDate } from './format';
import { Pill } from './Pill';

export function Receipt({ order }: { order: Order }) {
  const method = PAYMENT_METHODS.find((entry) => entry.id === order.paymentMethod)?.label;
  const { shipping } = order;

  return (
    <div className="space-y-5">
      <DemoBanner />
      <div className="text-center">
        <CircleCheck className="mx-auto size-10 text-emerald-600" aria-hidden />
        <h2 className="mt-2 text-lg font-semibold">Receipt</h2>
        <p className="mt-1 font-mono text-xs break-all text-muted">Order {order.id}</p>
        <p className="mt-1 text-xs text-muted">{formatDate(order.createdAt)}</p>
        <div className="mt-2">
          <Pill tone="green">{order.status}</Pill>
        </div>
      </div>

      <ul className="divide-y divide-line border-y border-line">
        {order.items.map((item) => (
          <li key={item.productId} className="flex justify-between gap-4 py-3 text-sm">
            <span>
              {item.title} <span className="text-muted">× {item.quantity}</span>
            </span>
            <span className="tabular-nums">{formatPrice(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <div className="flex justify-between text-base font-semibold">
        <span>Total</span>
        <span className="tabular-nums">{formatPrice(order.total)}</span>
      </div>

      <dl className="grid gap-4 rounded-xl bg-surface p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs font-medium text-muted uppercase">Ship to</dt>
          <dd className="mt-1">
            {shipping.fullName}
            <br />
            {shipping.address}
            <br />
            {shipping.city}, {shipping.postalCode}
            <br />
            {shipping.country}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-muted uppercase">Payment</dt>
          <dd className="mt-1">{method}</dd>
          <dt className="mt-3 text-xs font-medium text-muted uppercase">Contact</dt>
          <dd className="mt-1 break-all">{shipping.email}</dd>
        </div>
      </dl>

      <Button variant="secondary" className="w-full print:hidden" onClick={() => window.print()}>
        <Printer className="size-4" aria-hidden /> Print receipt
      </Button>
    </div>
  );
}
