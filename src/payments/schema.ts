import { z } from 'zod';

export const PAYMENT_METHODS = [
  { id: 'demo_card', label: 'Demo card', hint: 'Test Visa ending 4242' },
  { id: 'demo_wallet', label: 'Demo wallet', hint: 'Simulated one-tap wallet' },
  { id: 'demo_cod', label: 'Cash on delivery', hint: 'Simulated, nothing to pay' },
] as const;

export type PaymentMethodId = (typeof PAYMENT_METHODS)[number]['id'];

const text = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `${label} is required`)
    .max(max, `${label} is too long`);

// Length limits are mirrored in firestore.rules.
export const shippingSchema = z.object({
  fullName: text('Full name', 2, 100),
  email: z.email('Enter a valid email').max(200),
  address: text('Address', 5, 200),
  city: text('City', 2, 100),
  postalCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9][A-Za-z0-9 -]{2,11}$/, 'Enter a valid postal code'),
  country: text('Country', 2, 60),
});

export const checkoutSchema = z.object({
  shipping: shippingSchema,
  paymentMethod: z.enum(
    PAYMENT_METHODS.map((method) => method.id),
    { error: 'Choose a payment method' },
  ),
});

export type Shipping = z.infer<typeof shippingSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;
