import { useState, type FormEvent } from 'react';
import type { Listing } from '../api/types';
import { listingSchema, type ListingInput } from '../firestore/listingSchema';
import { Alert } from './Alert';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { Field } from './Field';
import { fieldErrors, focusFirstInvalid } from './formErrors';

interface Props {
  /** null creates a new listing. */
  listing: Listing | null;
  categories: string[];
  onSave: (input: ListingInput) => Promise<void>;
  onClose: () => void;
}

/** Mounted only while open, so its state resets for every listing. */
export function ListingFormDialog({ listing, categories, onSave, onClose }: Props) {
  const [values, setValues] = useState({
    title: listing?.title ?? '',
    price: listing ? String(listing.price) : '',
    category: listing?.category ?? '',
    stock: listing ? String(listing.stock) : '',
    description: listing?.description ?? '',
    imageUrl: listing?.imageUrl ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const bind = (name: keyof typeof values) => ({
    name,
    value: values[name],
    className: 'input',
    onChange: (event: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [name]: event.target.value })),
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const parsed = listingSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      focusFirstInvalid(event.currentTarget);
      return;
    }
    setErrors({});
    setSaveError(null);
    setSaving(true);
    try {
      await onSave(parsed.data);
      onClose();
    } catch (error) {
      console.error(error);
      setSaveError('Could not save. Check your permissions and connection, then try again.');
      setSaving(false);
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={listing ? 'Edit product' : 'New product'}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="listing-form" loading={saving}>
            {listing ? 'Save changes' : 'Create product'}
          </Button>
        </div>
      }
    >
      <form id="listing-form" onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        {saveError && (
          <Alert tone="error" className="sm:col-span-2">
            {saveError}
          </Alert>
        )}
        <Field label="Title" error={errors.title} className="sm:col-span-2">
          {(props) => <input {...props} {...bind('title')} />}
        </Field>
        <Field label="Price (USD)" error={errors.price}>
          {(props) => <input {...props} {...bind('price')} inputMode="decimal" />}
        </Field>
        <Field label="Stock" error={errors.stock}>
          {(props) => <input {...props} {...bind('stock')} inputMode="numeric" />}
        </Field>
        <Field label="Category" error={errors.category} className="sm:col-span-2">
          {(props) => (
            <>
              <input {...props} {...bind('category')} list="category-options" />
              <datalist id="category-options">
                {categories.map((category) => (
                  <option key={category} value={category} />
                ))}
              </datalist>
            </>
          )}
        </Field>
        <Field label="Image URL" error={errors.imageUrl} hint="Must start with https://" className="sm:col-span-2">
          {(props) => <input {...props} {...bind('imageUrl')} type="url" placeholder="https://…" />}
        </Field>
        <Field label="Description" error={errors.description} className="sm:col-span-2">
          {(props) => <textarea {...props} {...bind('description')} rows={4} />}
        </Field>
      </form>
    </Dialog>
  );
}
