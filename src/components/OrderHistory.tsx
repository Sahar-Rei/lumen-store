import { ChevronRight, Package } from 'lucide-react';
import { useEffect, useState } from 'react';
import { watchOrders, type Order } from '../firestore/orders';
import { formatPrice } from '../payments/money';
import { Alert } from './Alert';
import { Dialog } from './Dialog';
import { EmptyState } from './EmptyState';
import { formatDate } from './format';
import { Pill } from './Pill';
import { Receipt } from './Receipt';
import { Skeleton } from './Skeleton';

export function OrderHistory({ buyerId }: { buyerId: string }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<Order | null>(null);

  useEffect(() => {
    setOrders(null);
    setFailed(false);
    return watchOrders(buyerId, setOrders, (error) => {
      console.error('Could not load orders', error);
      setFailed(true);
    });
  }, [buyerId]);

  return (
    <section className="mt-12">
      <h2 className="mb-4 text-lg font-semibold">Past orders</h2>
      {failed ? (
        <Alert tone="error">Your orders couldn't be loaded. Reload the page to try again.</Alert>
      ) : orders === null ? (
        <Skeleton className="h-24 w-full" />
      ) : orders.length === 0 ? (
        <EmptyState icon={Package} title="No orders yet" />
      ) : (
        <ul className="card divide-y divide-line">
          {orders.map((order) => (
            <li key={order.id}>
              <button
                type="button"
                onClick={() => setSelected(order)}
                className="flex w-full items-center gap-4 p-4 text-left hover:bg-surface"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {order.items.map((item) => item.title).join(', ')}
                  </span>
                  <span className="block text-xs text-muted">{formatDate(order.createdAt)}</span>
                </span>
                <Pill tone="green">{order.status}</Pill>
                <span className="text-sm font-semibold tabular-nums">{formatPrice(order.total)}</span>
                <ChevronRight className="size-4 text-muted" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={selected !== null} onClose={() => setSelected(null)} title="Order details" size="sm">
        {selected && <Receipt order={selected} />}
      </Dialog>
    </section>
  );
}
