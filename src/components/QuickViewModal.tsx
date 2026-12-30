import type { Product } from '../api/types';
import { formatPrice } from '../payments/money';
import { Dialog } from './Dialog';
import { categoryLabel } from './format';
import { ProductBadges } from './Pill';
import { AddToCartButton } from './ProductCard';
import { ProductImage } from './ProductImage';

export function QuickViewModal({ product, onClose }: { product: Product | null; onClose: () => void }) {
  return (
    <Dialog open={product !== null} onClose={onClose} title="Quick view">
      {product && (
        <div className="grid gap-6 sm:grid-cols-2">
          <ProductImage src={product.imageUrl} alt={product.title} className="aspect-square w-full" />
          <div className="flex flex-col">
            <ProductBadges product={product} />
            <h3 className="mt-3 text-xl font-semibold tracking-tight">{product.title}</h3>
            <p className="mt-1 text-sm text-muted">{categoryLabel(product.category)}</p>
            <p className="mt-3 text-2xl font-semibold tabular-nums">{formatPrice(product.price)}</p>
            <p className="mt-3 text-sm leading-6 whitespace-pre-line text-muted">{product.description}</p>
            <p className="mt-3 text-xs text-muted">{product.stock} in stock</p>
            {/* Close first: the cart drawer opens in its place. */}
            <div className="mt-auto pt-5" onClick={onClose}>
              <AddToCartButton product={product} className="w-full" />
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
}
