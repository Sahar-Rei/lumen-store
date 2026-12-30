import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { watchListings, watchOverrides } from '../firestore/products';
import { catalogAdapter } from './adapters';
import { mergeCatalog } from './mergeCatalog';
import type { ApiProduct, Listing, Product, ProductOverride } from './types';

interface Loadable<T> {
  data: T | null;
  error: boolean;
}

const pending = { data: null, error: false };

interface CatalogContextValue {
  /** True until the API and both Firestore collections have answered. */
  loading: boolean;
  /** Store data is unavailable, so API prices and visibility can't be trusted. */
  storeError: boolean;
  /** Only the external API failed; Firestore listings still work. */
  apiError: boolean;
  /** Everything, including hidden items (admin view). */
  allProducts: Product[];
  /** What shoppers may see and buy. */
  products: Product[];
  apiProducts: ApiProduct[];
  overrides: ReadonlyMap<string, ProductOverride>;
  listings: Listing[];
  retry: () => void;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [api, setApi] = useState<Loadable<ApiProduct[]>>(pending);
  const [overrides, setOverrides] = useState<Loadable<Map<string, ProductOverride>>>(pending);
  const [listings, setListings] = useState<Loadable<Listing[]>>(pending);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setApi(pending);
    catalogAdapter
      .fetchProducts(controller.signal)
      .then((data) => setApi({ data, error: false }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error('Catalog API failed', error);
        setApi({ data: null, error: true });
      });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    setOverrides(pending);
    setListings(pending);
    const stopOverrides = watchOverrides(
      (data) => setOverrides({ data, error: false }),
      (error) => {
        console.error('Could not load overrides', error);
        setOverrides({ data: null, error: true });
      },
    );
    const stopListings = watchListings(
      (data) => setListings({ data, error: false }),
      (error) => {
        console.error('Could not load listings', error);
        setListings({ data: null, error: true });
      },
    );
    return () => {
      stopOverrides();
      stopListings();
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const value = useMemo<CatalogContextValue>(() => {
    const storeError = overrides.error || listings.error;
    const loading =
      !storeError && (overrides.data === null || listings.data === null || (api.data === null && !api.error));
    const overrideMap = overrides.data ?? new Map<string, ProductOverride>();
    // Fail closed: without overrides, hidden items and old prices would reappear.
    const allProducts =
      loading || storeError ? [] : mergeCatalog(api.data ?? [], overrideMap, listings.data ?? []);
    return {
      loading,
      storeError,
      apiError: api.error,
      allProducts,
      products: allProducts.filter((product) => !product.hidden),
      apiProducts: api.data ?? [],
      overrides: overrideMap,
      listings: listings.data ?? [],
      retry,
    };
  }, [api, overrides, listings, retry]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const context = useContext(CatalogContext);
  if (!context) throw new Error('useCatalog must be used inside CatalogProvider');
  return context;
}
