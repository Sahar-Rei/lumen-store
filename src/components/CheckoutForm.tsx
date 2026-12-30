import { useState, type FormEvent } from 'react';
import { formatPrice } from '../payments/money';
import { checkoutSchema, PAYMENT_METHODS, type CheckoutInput } from '../payments/schema';
import { Alert } from './Alert';
import { Button } from './Button';
import { Field } from './Field';
import { fieldErrors, focusFirstInvalid } from './formErrors';

interface Props {
  defaultName: string;
  defaultEmail: string;
  total: number;
  processing: boolean;
  blockedReason: string | null;
  onSubmit: (input: CheckoutInput, forceDecline: boolean) => void;
}

export function CheckoutForm({ defaultName, defaultEmail, total, processing, blockedReason, onSubmit }: Props) {
  const [shipping, setShipping] = useState({
    fullName: defaultName,
    email: defaultEmail,
    address: '',
    city: '',
    postalCode: '',
    country: '',
  });
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0].id);
  const [forceDecline, setForceDecline] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const bind = (name: keyof typeof shipping, autoComplete: string) => ({
    name,
    autoComplete,
    value: shipping[name],
    className: 'input',
    onChange: (event: { target: { value: string } }) =>
      setShipping((current) => ({ ...current, [name]: event.target.value })),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (processing || blockedReason) return;
    const parsed = checkoutSchema.safeParse({ shipping, paymentMethod });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      focusFirstInvalid(event.currentTarget);
      return;
    }
    setErrors({});
    onSubmit(parsed.data, forceDecline);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset disabled={processing} className="space-y-6">
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Shipping details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" error={errors['shipping.fullName']}>
              {(props) => <input {...props} {...bind('fullName', 'name')} />}
            </Field>
            <Field label="Email" error={errors['shipping.email']}>
              {(props) => <input {...props} {...bind('email', 'email')} type="email" />}
            </Field>
            <Field label="Address" error={errors['shipping.address']} className="sm:col-span-2">
              {(props) => <input {...props} {...bind('address', 'street-address')} />}
            </Field>
            <Field label="City" error={errors['shipping.city']}>
              {(props) => <input {...props} {...bind('city', 'address-level2')} />}
            </Field>
            <Field label="Postal code" error={errors['shipping.postalCode']}>
              {(props) => <input {...props} {...bind('postalCode', 'postal-code')} />}
            </Field>
            <Field label="Country" error={errors['shipping.country']} className="sm:col-span-2">
              {(props) => <input {...props} {...bind('country', 'country-name')} />}
            </Field>
          </div>
        </section>

        <fieldset className="card p-5">
          <legend className="sr-only">Payment method</legend>
          <h2 aria-hidden className="mb-4 font-semibold">
            Payment method
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {PAYMENT_METHODS.map((method) => (
              <label
                key={method.id}
                className="flex cursor-pointer gap-3 rounded-lg border border-line p-3 has-checked:border-accent has-checked:bg-blue-50/50"
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={method.id}
                  checked={paymentMethod === method.id}
                  onChange={() => setPaymentMethod(method.id)}
                  className="mt-0.5 accent-accent"
                />
                <span>
                  <span className="block text-sm font-medium">{method.label}</span>
                  <span className="block text-xs text-muted">{method.hint}</span>
                </span>
              </label>
            ))}
          </div>
          {errors.paymentMethod && <p className="mt-2 text-xs text-red-600">{errors.paymentMethod}</p>}

          <label className="mt-4 flex cursor-pointer items-center gap-2 rounded-lg bg-surface px-3 py-2.5 text-sm">
            <input
              type="checkbox"
              checked={forceDecline}
              onChange={(event) => setForceDecline(event.target.checked)}
              className="accent-accent"
            />
            QA: simulate a declined payment
          </label>
        </fieldset>

        {blockedReason && <Alert tone="warning">{blockedReason}</Alert>}

        <Button type="submit" className="w-full" loading={processing} disabled={Boolean(blockedReason)}>
          {processing ? 'Processing…' : `Pay ${formatPrice(total)} (demo)`}
        </Button>
      </fieldset>
    </form>
  );
}
