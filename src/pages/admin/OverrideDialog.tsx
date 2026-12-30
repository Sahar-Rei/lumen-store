import { useState, type FormEvent } from 'react';
import { z } from 'zod';
import type { OverrideDraft } from '../../api/mergeCatalog';
import type { ApiProduct, Product } from '../../api/types';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Field } from '../../components/Field';
import { fieldErrors, focusFirstInvalid } from '../../components/formErrors';
import { priceField, stockField } from '../../firestore/listingSchema';
import { formatPrice } from '../../payments/money';

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200, 'At most 200 characters'),
  price: priceField,
  stock: stockField,
  visible: z.boolean(),
});

interface Props {
  base: ApiProduct;
  current: Product;
  onSave: (draft: OverrideDraft) => Promise<void>;
  onClose: () => void;
}

export function OverrideDialog({ base, current, onSave, onClose }: Props) {
  const [values, setValues] = useState({
    title: current.title,
    price: String(current.price),
    stock: String(current.stock),
    visible: !current.hidden,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      focusFirstInvalid(event.currentTarget);
      return;
    }
    setErrors({});
    setSaveError(false);
    setSaving(true);
    try {
      await onSave(parsed.data);
      onClose();
    } catch (error) {
      console.error(error);
      setSaveError(true);
      setSaving(false);
    }
  }

  const bind = (name: 'title' | 'price' | 'stock') => ({
    value: values[name],
    className: 'input',
    onChange: (event: { target: { value: string } }) =>
      setValues((state) => ({ ...state, [name]: event.target.value })),
  });

  return (
    <Dialog
      open
      onClose={onClose}
      title="Override API product"
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="override-form" loading={saving}>
            Save override
          </Button>
        </div>
      }
    >
      <form id="override-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {saveError && <Alert tone="error">Could not save the override.</Alert>}
        <Field label="Title" error={errors.title} hint={`API: ${base.title}`}>
          {(props) => <input {...props} {...bind('title')} />}
        </Field>
        <Field label="Price (USD)" error={errors.price} hint={`API: ${formatPrice(base.price)}`}>
          {(props) => <input {...props} {...bind('price')} inputMode="decimal" />}
        </Field>
        <Field label="Stock" error={errors.stock} hint={`API: ${base.stock}`}>
          {(props) => <input {...props} {...bind('stock')} inputMode="numeric" />}
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="accent-accent"
            checked={values.visible}
            onChange={(event) => setValues((state) => ({ ...state, visible: event.target.checked }))}
          />
          Visible in the catalog
        </label>
      </form>
    </Dialog>
  );
}
