import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useEffect } from 'react';
import { maxQuantityFor, type CartLine } from '../app/cart/cartLines';
import { useCart } from '../app/cart/CartProvider';
import { useCatalog } from '../api/CatalogProvider';
import { formatPrice } from '../payments/money';
import { buttonClasses } from './Button';
import { Dialog } from './Dialog';
import { EmptyState } from './EmptyState';
import { ProductImage } from './ProductImage';
import { PageSkeleton } from './Skeleton';

export function CartLineItem({ line }: { line: CartLine }) {
  const { setQuantity, remove } = useCart();
  const { product, quantity, requested, available } = line;
  const title = product?.title ?? 'This item is no longer available';

  return (
    <li className="flex gap-3 py-4">
      <ProductImage src={product?.imageUrl ?? ''} alt="" className="size-16 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
        {!available && (
          <p className="text-xs text-red-600">
            {product ? 'Out of stock — remove to continue' : 'Remove it to continue'}
          </p>
        )}
        {available && requested > quantity && (
          <p className="text-xs text-amber-700">Reduced to the {quantity} in stock</p>
        )}
        {product && available && (
          <div className="mt-2 flex items-center gap-1">
            <button
              type="button"
              aria-label={`Decrease quantity of ${title}`}
              disabled={quantity <= 1}
              onClick={() => setQuantity(line.productId, quantity - 1)}
              className="rounded-md border border-line p-1 hover:bg-soft disabled:opacity-40"
            >
              <Minus className="size-3.5" aria-hidden />
            </button>
            <span className="w-8 text-center text-sm tabular-nums">{quantity}</span>
            <button
              type="button"
              aria-label={`Increase quantity of ${title}`}
              disabled={quantity >= maxQuantityFor(product)}
              onClick={() => setQuantity(line.productId, quantity + 1)}
              className="rounded-md border border-line p-1 hover:bg-soft disabled:opacity-40"
            >
              <Plus className="size-3.5" aria-hidden />
            </button>
          </div>
        )}
      </div>
      <div className="flex flex-col items-end justify-between">
        <p className="text-sm font-semibold tabular-nums">
          {product && available ? formatPrice(product.price * quantity) : '—'}
        </p>
        <button
          type="button"
          onClick={() => remove(line.productId)}
          aria-label={`Remove ${title}`}
          className="rounded-md p-1 text-muted hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>
    </li>
  );
}

export function CartDrawer() {
  const { isOpen, close, lines, total, count } = useCart();
  const { loading, storeError } = useCatalog();
  const { pathname } = useLocation();

  useEffect(close, [pathname, close]);

  return (
    <Dialog
      open={isOpen}
      onClose={close}
      title="Your cart"
      variant="drawer"
      footer={
        lines.length > 0 ? (
          <div>
            <div className="mb-3 flex justify-between text-sm">
              <span className="text-muted">Subtotal</span>
              <span className="font-semibold tabular-nums">{formatPrice(total)}</span>
            </div>
            <Link to="/orders" onClick={close} className={buttonClasses('primary', 'md', 'w-full')}>
              Go to checkout
            </Link>
          </div>
        ) : undefined
      }
    >
      {storeError ? (
        <p className="text-sm text-red-600">The catalog is unavailable, so prices can't be shown.</p>
      ) : loading && count > 0 ? (
        <PageSkeleton />
      ) : lines.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="Your cart is empty" description="Add something from the catalog." />
      ) : (
        <ul className="-my-4 divide-y divide-line">
          {lines.map((line) => (
            <CartLineItem key={line.productId} line={line} />
          ))}
        </ul>
      )}
    </Dialog>
  );
}
