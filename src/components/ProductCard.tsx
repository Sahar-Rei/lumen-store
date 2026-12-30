import { Eye, Plus } from 'lucide-react';
import { maxQuantityFor } from '../app/cart/cartLines';
import { useCart } from '../app/cart/CartProvider';
import type { Product } from '../api/types';
import { formatPrice } from '../payments/money';
import { Button } from './Button';
import { categoryLabel } from './format';
import { ProductBadges } from './Pill';
import { ProductImage } from './ProductImage';

/** Disables "Add" once the cart already holds everything that is in stock. */
export function AddToCartButton({ product, className = '' }: { product: Product; className?: string }) {
  const { lines, add, open } = useCart();
  const inCart = lines.find((line) => line.productId === product.id)?.requested ?? 0;
  const soldOut = product.stock === 0;
  const maxed = !soldOut && inCart >= maxQuantityFor(product);

  return (
    <Button
      className={className}
      disabled={soldOut || maxed}
      onClick={() => {
        add(product.id);
        open();
      }}
    >
      {!soldOut && !maxed && <Plus className="size-4" aria-hidden />}
      {soldOut ? 'Sold out' : maxed ? 'Max in cart' : 'Add to Cart'}
    </Button>
  );
}

export function ProductCard({ product, onQuickView }: { product: Product; onQuickView: () => void }) {
  return (
    <article className="card group flex flex-col p-4 transition-shadow hover:shadow-sm">
      <button
        type="button"
        onClick={onQuickView}
        aria-label={`Quick view: ${product.title}`}
        className="relative block w-full rounded-lg"
      >
        <ProductImage src={product.imageUrl} alt="" className="aspect-square w-full" />
        <span className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-1.5 rounded-lg border border-line bg-white/90 py-1.5 text-xs font-medium opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <Eye className="size-3.5" aria-hidden /> Quick view
        </span>
      </button>

      <div className="mt-4 flex flex-1 flex-col">
        <ProductBadges product={product} />
        <h3 className="mt-2 line-clamp-2 text-sm font-medium">{product.title}</h3>
        <p className="mt-0.5 text-xs text-muted">{categoryLabel(product.category)}</p>
        <p className="mt-auto pt-3 text-lg font-semibold tabular-nums">{formatPrice(product.price)}</p>
        <AddToCartButton product={product} className="mt-3 w-full" />
      </div>
    </article>
  );
}
