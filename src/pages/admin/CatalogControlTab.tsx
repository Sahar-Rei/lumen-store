import { Eye, EyeOff, Pencil, RotateCcw, Search } from 'lucide-react';
import { useState } from 'react';
import { catalogAdapter } from '../../api/adapters';
import { useCatalog } from '../../api/CatalogProvider';
import { applyOverride, buildOverride, type OverrideDraft } from '../../api/mergeCatalog';
import type { ApiProduct } from '../../api/types';
import { useAuth } from '../../auth/AuthProvider';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { ListingManager } from '../../components/ListingManager';
import { Pill } from '../../components/Pill';
import { ProductImage } from '../../components/ProductImage';
import { PageSkeleton } from '../../components/Skeleton';
import { useToast } from '../../components/Toast';
import { revertOverride, saveOverride } from '../../firestore/products';
import { formatPrice } from '../../payments/money';
import { OverrideDialog } from './OverrideDialog';

type Filter = 'all' | 'overridden' | 'hidden';

export function CatalogControlTab() {
  const { user } = useAuth();
  const { apiProducts, overrides, loading, storeError, apiError, retry } = useCatalog();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<ApiProduct | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (loading) return <PageSkeleton />;
  if (storeError) {
    return (
      <Alert tone="error">
        Store data couldn't be loaded.{' '}
        <button type="button" className="font-medium underline" onClick={retry}>
          Try again
        </button>
      </Alert>
    );
  }

  const uid = user?.uid ?? '';

  async function persist(base: ApiProduct, draft: OverrideDraft) {
    const override = buildOverride(base, draft);
    if (override) await saveOverride(base.id, override, uid);
    else await revertOverride(base.id);
    toast('Catalog updated');
  }

  async function run(id: string, action: () => Promise<void>) {
    setBusyId(id);
    try {
      await action();
    } catch (error) {
      console.error(error);
      toast('Change could not be saved', 'error');
    } finally {
      setBusyId(null);
    }
  }

  const needle = query.trim().toLowerCase();
  const rows = apiProducts
    .map((base) => ({ base, current: applyOverride(base, overrides.get(base.id)) }))
    .filter(({ base, current }) => {
      if (filter === 'overridden' && !overrides.has(base.id)) return false;
      if (filter === 'hidden' && !current.hidden) return false;
      return !needle || `${current.title} ${base.title} ${base.id}`.toLowerCase().includes(needle);
    });

  return (
    <div className="space-y-12">
      <section>
        <h2 className="text-lg font-semibold">
          API catalog <span className="text-sm font-normal text-muted">({catalogAdapter.label})</span>
        </h2>
        <p className="mt-1 text-sm text-muted">
          Overrides are stored in Firestore. The API itself is never modified, so you can always revert.
        </p>

        {apiError && (
          <Alert tone="warning" className="mt-4">
            The API is unreachable.{' '}
            <button type="button" className="font-medium underline" onClick={retry}>
              Try again
            </button>
          </Alert>
        )}

        <div className="mt-4 mb-4 grid gap-3 sm:grid-cols-[1fr_auto]">
          <label className="relative">
            <span className="sr-only">Search API products</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              className="input pl-9"
              placeholder="Search by title or ID"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <select
            aria-label="Filter API products"
            className="input sm:w-48"
            value={filter}
            onChange={(event) => setFilter(event.target.value as Filter)}
          >
            <option value="all">All items</option>
            <option value="overridden">Overridden</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>

        <ul className="card max-h-[36rem] divide-y divide-line overflow-y-auto">
          {rows.length === 0 && <li className="p-6 text-center text-sm text-muted">No matching items.</li>}
          {rows.map(({ base, current }) => (
            <li key={base.id} className="flex flex-wrap items-center gap-4 p-4">
              <ProductImage src={base.imageUrl} alt="" className="size-12 shrink-0" />
              <div className="min-w-44 flex-1">
                <p className="text-sm font-medium">{current.title}</p>
                {current.title !== base.title && <p className="text-xs text-muted line-through">{base.title}</p>}
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[11px] text-muted">{base.id}</span>
                  <Pill tone="blue">API</Pill>
                  {current.edited && <Pill tone="amber">Edited</Pill>}
                  {current.hidden && <Pill tone="red">Hidden</Pill>}
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-x-6 text-right text-sm tabular-nums">
                <div>
                  <dt className="text-[11px] text-muted">Price</dt>
                  <dd className="font-semibold">{formatPrice(current.price)}</dd>
                  {current.price !== base.price && (
                    <dd className="text-xs text-muted line-through">{formatPrice(base.price)}</dd>
                  )}
                </div>
                <div>
                  <dt className="text-[11px] text-muted">Stock</dt>
                  <dd className="font-semibold">{current.stock}</dd>
                  {current.stock !== base.stock && <dd className="text-xs text-muted line-through">{base.stock}</dd>}
                </div>
              </dl>
              <div className="flex gap-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busyId !== null}
                  aria-label={current.hidden ? `Show ${current.title}` : `Hide ${current.title}`}
                  aria-pressed={current.hidden}
                  onClick={() =>
                    void run(base.id, () =>
                      persist(base, {
                        title: current.title,
                        price: current.price,
                        stock: current.stock,
                        visible: current.hidden,
                      }),
                    )
                  }
                >
                  {current.hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setEditing(base)}>
                  <Pencil className="size-3.5" aria-hidden /> Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={!overrides.has(base.id) || busyId !== null}
                  onClick={() =>
                    void run(base.id, async () => {
                      await revertOverride(base.id);
                      toast('Reverted to API data');
                    })
                  }
                >
                  <RotateCcw className="size-3.5" aria-hidden /> Revert
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <ListingManager heading="Your store products" />

      {editing && (
        <OverrideDialog
          base={editing}
          current={applyOverride(editing, overrides.get(editing.id))}
          onSave={(draft) => persist(editing, draft)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
