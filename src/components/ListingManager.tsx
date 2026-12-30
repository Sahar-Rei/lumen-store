import { Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useCatalog } from '../api/CatalogProvider';
import type { Listing } from '../api/types';
import { useAuth } from '../auth/AuthProvider';
import { createListing, deleteListing, updateListing } from '../firestore/products';
import type { ListingInput } from '../firestore/listingSchema';
import { formatPrice } from '../payments/money';
import { Alert } from './Alert';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';
import { EmptyState } from './EmptyState';
import { categoryLabel } from './format';
import { ListingFormDialog } from './ListingFormDialog';
import { Pill, StockPill } from './Pill';
import { ProductImage } from './ProductImage';
import { PageSkeleton } from './Skeleton';
import { useToast } from './Toast';

/** CRUD for the signed-in user's own documents in sellerProducts. */
export function ListingManager({ heading }: { heading: string }) {
  const { user, isAdmin } = useAuth();
  const { listings, products, loading, storeError, retry } = useCatalog();
  const toast = useToast();
  const [editing, setEditing] = useState<{ listing: Listing | null } | null>(null);
  const [deleting, setDeleting] = useState<Listing | null>(null);
  const [busy, setBusy] = useState(false);

  const uid = user?.uid ?? '';
  const mine = useMemo(() => listings.filter((listing) => listing.sellerId === uid), [listings, uid]);
  const categories = useMemo(() => [...new Set(products.map((product) => product.category))].sort(), [products]);

  if (loading) return <PageSkeleton />;
  if (storeError) {
    return (
      <Alert tone="error">
        Listings couldn't be loaded.{' '}
        <button type="button" className="font-medium underline" onClick={retry}>
          Try again
        </button>
      </Alert>
    );
  }

  async function save(input: ListingInput) {
    if (editing?.listing) await updateListing(editing.listing, input, uid);
    else await createListing(input, uid, isAdmin ? 'store' : 'seller');
    toast(editing?.listing ? 'Product updated' : 'Product created');
  }

  async function confirmDelete() {
    if (!deleting || busy) return;
    setBusy(true);
    try {
      await deleteListing(deleting, uid);
      toast('Product deleted');
      setDeleting(null);
    } catch (error) {
      console.error(error);
      setDeleting(null);
      toast('Could not delete the product', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">
          {heading} <span className="text-sm font-normal text-muted">({mine.length})</span>
        </h2>
        <Button onClick={() => setEditing({ listing: null })}>
          <Plus className="size-4" aria-hidden /> Add product
        </Button>
      </div>

      {mine.length === 0 ? (
        <EmptyState icon={Package} title="No products yet" description="Create your first listing to see it in the catalog." />
      ) : (
        <ul className="card divide-y divide-line">
          {mine.map((listing) => (
            <li key={listing.id} className="flex flex-wrap items-center gap-4 p-4">
              <ProductImage src={listing.imageUrl} alt="" className="size-14 shrink-0" />
              <div className="min-w-40 flex-1">
                <p className="text-sm font-medium">{listing.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  <span>{categoryLabel(listing.category)}</span>
                  <Pill tone={listing.origin === 'store' ? 'zinc' : 'violet'}>
                    {listing.origin === 'store' ? 'Store' : 'Seller'}
                  </Pill>
                  <StockPill stock={listing.stock} />
                  <span>{listing.stock} units</span>
                </div>
              </div>
              <p className="text-sm font-semibold tabular-nums">{formatPrice(listing.price)}</p>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setEditing({ listing })}>
                  <Pencil className="size-3.5" aria-hidden /> Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleting(listing)}
                  aria-label={`Delete ${listing.title}`}
                >
                  <Trash2 className="size-3.5" aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <ListingFormDialog
          listing={editing.listing}
          categories={categories}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        title="Delete product?"
        message={`“${deleting?.title ?? ''}” will be removed from the catalog. This can't be undone.`}
        confirmLabel="Delete"
        tone="danger"
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
      />
    </section>
  );
}
