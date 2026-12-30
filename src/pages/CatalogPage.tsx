import { PackageSearch, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useCatalog } from '../api/CatalogProvider';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { categoryLabel } from '../components/format';
import { PageHeader } from '../components/PageHeader';
import { ProductCard } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { ProductGridSkeleton } from '../components/Skeleton';

type Sort = 'featured' | 'price-asc' | 'price-desc';

export function CatalogPage() {
  const { products, loading, storeError, apiError, retry } = useCatalog();
  const [params, setParams] = useSearchParams();
  const [quickViewId, setQuickViewId] = useState<string | null>(null);

  const query = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const rawSort = params.get('sort');
  const sort: Sort = rawSort === 'price-asc' || rawSort === 'price-desc' ? rawSort : 'featured';

  // Filters live in the URL so a view can be bookmarked or shared.
  const setParam = (key: string, value: string) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  };

  const categories = useMemo(() => [...new Set(products.map((product) => product.category))].sort(), [products]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = products.filter(
      (product) =>
        (!category || product.category === category) &&
        (!needle || `${product.title} ${product.description}`.toLowerCase().includes(needle)),
    );
    if (sort === 'featured') return filtered;
    const direction = sort === 'price-asc' ? 1 : -1;
    return filtered.sort((a, b) => (a.price - b.price) * direction);
  }, [products, query, category, sort]);

  // Looked up by id so the modal reflects live price and stock changes.
  const quickView = products.find((product) => product.id === quickViewId) ?? null;

  return (
    <>
      <PageHeader title="Catalog" description="Curated essentials from our store and independent sellers." />

      <div className="mb-8 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <label className="relative">
          <span className="sr-only">Search products</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            className="input pl-9"
            placeholder="Search products"
            value={query}
            onChange={(event) => setParam('q', event.target.value)}
          />
        </label>
        <select
          aria-label="Category"
          className="input sm:w-52"
          value={category}
          onChange={(event) => setParam('category', event.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((value) => (
            <option key={value} value={value}>
              {categoryLabel(value)}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort"
          className="input sm:w-48"
          value={sort}
          onChange={(event) => setParam('sort', event.target.value === 'featured' ? '' : event.target.value)}
        >
          <option value="featured">Featured</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
      </div>

      {storeError && (
        <Alert tone="error">
          The store catalog couldn't be loaded. Check your connection and that firestore.rules is deployed.{' '}
          <button type="button" className="font-medium underline" onClick={retry}>
            Try again
          </button>
        </Alert>
      )}
      {apiError && !storeError && !loading && (
        <Alert tone="warning" className="mb-6">
          The product API is unreachable, so only store and seller listings are shown.{' '}
          <button type="button" className="font-medium underline" onClick={retry}>
            Try again
          </button>
        </Alert>
      )}

      {loading ? (
        <ProductGridSkeleton />
      ) : storeError ? null : visible.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title="No products found"
          description="Try a different search or category."
          action={
            (query || category) && (
              <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted" aria-live="polite">
            {visible.length} product{visible.length === 1 ? '' : 's'}
          </p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible.map((product) => (
              <ProductCard key={product.id} product={product} onQuickView={() => setQuickViewId(product.id)} />
            ))}
          </div>
        </>
      )}

      <QuickViewModal product={quickView} onClose={() => setQuickViewId(null)} />
    </>
  );
}
