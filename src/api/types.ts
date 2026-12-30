/** Normalised product as returned by any catalog adapter. */
export interface ApiProduct {
  id: string;
  title: string;
  price: number;
  category: string;
  stock: number;
  description: string;
  imageUrl: string;
}

export interface CatalogAdapter {
  id: string;
  label: string;
  fetchProducts(signal?: AbortSignal): Promise<ApiProduct[]>;
}

/** Admin changes layered over an API product. */
export interface ProductOverride {
  title?: string;
  price?: number;
  stock?: number;
  hidden: boolean;
}

export type ListingOrigin = 'seller' | 'store';

/** A product stored in Firestore (seller listing or admin store product). */
export interface Listing {
  id: string;
  title: string;
  price: number;
  category: string;
  stock: number;
  description: string;
  imageUrl: string;
  sellerId: string;
  origin: ListingOrigin;
  createdAt: Date | null;
}

export type ProductSource = 'api' | ListingOrigin;

/** What the storefront renders. */
export interface Product extends ApiProduct {
  source: ProductSource;
  edited: boolean;
  hidden: boolean;
}
