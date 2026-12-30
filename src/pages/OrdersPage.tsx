import { ShoppingBag } from 'lucide-react';
import { Link } from 'react-router';
import { useCart } from '../app/cart/CartProvider';
import { useCatalog } from '../api/CatalogProvider';
import { useAuth } from '../auth/AuthProvider';
import { Alert } from '../components/Alert';
import { Button, buttonClasses } from '../components/Button';
import { CartLineItem } from '../components/CartDrawer';
import { CheckoutForm } from '../components/CheckoutForm';
import { DemoBanner } from '../components/DemoBanner';
import { EmptyState } from '../components/EmptyState';
import { OrderHistory } from '../components/OrderHistory';
import { PageHeader } from '../components/PageHeader';
import { Receipt } from '../components/Receipt';
import { PageSkeleton } from '../components/Skeleton';
import { formatPrice } from '../payments/money';
import { useCheckout } from '../payments/useCheckout';

export function OrdersPage() {
  const { user } = useAuth();
  const { loading, storeError } = useCatalog();
  const { lines, orderItems, total, hasUnavailable, clear } = useCart();
  const { state, submit, reset } = useCheckout();

  if (!user) return null;

  function renderCheckout(buyerId: string) {
    if (state.status === 'succeeded') {
      return (
        <div className="card mx-auto max-w-lg p-6">
          <Receipt order={state.order} />
          <Button className="mt-3 w-full print:hidden" onClick={reset}>
            Done
          </Button>
        </div>
      );
    }
    if (loading) return <PageSkeleton />;
    if (storeError) return <Alert tone="error">Checkout is unavailable while the catalog can't be loaded.</Alert>;
    if (lines.length === 0) {
      return (
        <EmptyState
          icon={ShoppingBag}
          title="Nothing to check out"
          description="Your cart is empty."
          action={
            <Link to="/" className={buttonClasses('primary')}>
              Browse the catalog
            </Link>
          }
        />
      );
    }

    return (
      <div className="space-y-6">
        <DemoBanner />
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
          <div className="order-2 space-y-4 lg:order-1">
            {state.status === 'declined' && (
              <Alert tone="error" onDismiss={reset}>
                <strong>Payment declined.</strong> {state.reason} Your cart is unchanged.
              </Alert>
            )}
            {state.status === 'idle' && state.error && <Alert tone="error">{state.error}</Alert>}
            <CheckoutForm
              defaultName={user?.displayName ?? ''}
              defaultEmail={user?.email ?? ''}
              total={total}
              processing={state.status === 'processing'}
              blockedReason={hasUnavailable ? 'Remove the unavailable items from your order summary first.' : null}
              onSubmit={(input, forceDecline) =>
                void submit({ buyerId, items: orderItems, input, forceDecline, onPaid: clear })
              }
            />
          </div>
          <aside className="card order-1 p-5 lg:sticky lg:top-24 lg:order-2">
            <h2 className="font-semibold">Order summary</h2>
            {/* Frozen while paying, so the charged amount matches what is shown. */}
            <fieldset disabled={state.status === 'processing'}>
              <ul className="divide-y divide-line">
                {lines.map((line) => (
                  <CartLineItem key={line.productId} line={line} />
                ))}
              </ul>
            </fieldset>
            <div className="flex justify-between border-t border-line pt-4 font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatPrice(total)}</span>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Checkout & Orders" description="Review your cart, pay with the demo processor, see past orders." />
      {renderCheckout(user.uid)}
      <OrderHistory buyerId={user.uid} />
    </>
  );
}
