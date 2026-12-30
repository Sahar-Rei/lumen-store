import type { ApiProduct, Listing, Product, ProductOverride } from './types';

export function applyOverride(base: ApiProduct, override: ProductOverride | undefined): Product {
  return {
    ...base,
    title: override?.title ?? base.title,
    price: override?.price ?? base.price,
    stock: override?.stock ?? base.stock,
    source: 'api',
    edited:
      override?.title !== undefined || override?.price !== undefined || override?.stock !== undefined,
    hidden: override?.hidden ?? false,
  };
}

function listingToProduct(listing: Listing): Product {
  const { sellerId: _sellerId, createdAt: _createdAt, origin, ...fields } = listing;
  return { ...fields, source: origin, edited: false, hidden: false };
}

/**
 * Newest Firestore listings first, then API products with overrides applied.
 * Hidden items are kept so the admin console can show them; filter for shoppers.
 */
export function mergeCatalog(
  apiProducts: readonly ApiProduct[],
  overrides: ReadonlyMap<string, ProductOverride>,
  listings: readonly Listing[],
): Product[] {
  const own = [...listings]
    .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
    .map(listingToProduct);
  const fromApi = apiProducts.map((item) => applyOverride(item, overrides.get(item.id)));
  return [...own, ...fromApi];
}

export interface OverrideDraft {
  title: string;
  price: number;
  stock: number;
  visible: boolean;
}

/**
 * Keeps only what differs from the raw API item, so untouched fields keep
 * following the API. Returns null when no override is needed at all.
 */
export function buildOverride(base: ApiProduct, draft: OverrideDraft): ProductOverride | null {
  const override: ProductOverride = { hidden: !draft.visible };
  if (draft.title !== base.title) override.title = draft.title;
  if (draft.price !== base.price) override.price = draft.price;
  if (draft.stock !== base.stock) override.stock = draft.stock;
  const unchanged = draft.visible && Object.keys(override).length === 1;
  return unchanged ? null : override;
}
