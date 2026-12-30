import type { Product } from '../../api/types';

export const MAX_QUANTITY = 99;

export interface CartEntry {
  productId: string;
  quantity: number;
}

export interface CartLine {
  productId: string;
  /** Undefined when the item was deleted or hidden since it was added. */
  product: Product | undefined;
  /** Clamped to what can currently be bought. */
  quantity: number;
  requested: number;
  available: boolean;
}

export const maxQuantityFor = (product: Product) => Math.min(product.stock, MAX_QUANTITY);

/** Only ids and quantities are stored, so prices always come from the live catalog. */
export function resolveCartLines(entries: readonly CartEntry[], products: readonly Product[]): CartLine[] {
  const byId = new Map(products.map((product) => [product.id, product]));
  return entries.map((entry) => {
    const product = byId.get(entry.productId);
    const quantity = product ? Math.min(entry.quantity, maxQuantityFor(product)) : 0;
    return {
      productId: entry.productId,
      product,
      quantity,
      requested: entry.quantity,
      available: quantity > 0,
    };
  });
}
