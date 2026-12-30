import { z } from 'zod';

// These limits are mirrored in firestore.rules.
export const LIMITS = {
  title: { min: 3, max: 120 },
  price: { max: 1_000_000 },
  stock: { max: 1_000_000 },
  category: { min: 2, max: 40 },
  description: { min: 10, max: 2000 },
  imageUrl: { max: 2000 },
} as const;

const numberFromInput = (message: string) =>
  z
    .string()
    .trim()
    .min(1, message)
    .transform(Number)
    .pipe(z.number({ error: message }));

export const priceField = numberFromInput('Enter a price').pipe(
  z
    .number()
    .positive('Price must be greater than 0')
    .max(LIMITS.price.max, 'Price is too high')
    .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, 'Use at most 2 decimals'),
);

export const stockField = numberFromInput('Enter the stock quantity').pipe(
  z
    .number()
    .int('Stock must be a whole number')
    .min(0, 'Stock cannot be negative')
    .max(LIMITS.stock.max, 'Stock is too high'),
);

export const listingSchema = z.object({
  title: z
    .string()
    .trim()
    .min(LIMITS.title.min, `At least ${LIMITS.title.min} characters`)
    .max(LIMITS.title.max, `At most ${LIMITS.title.max} characters`),
  price: priceField,
  stock: stockField,
  category: z
    .string()
    .trim()
    .toLowerCase()
    .transform((value) => value.replace(/\s+/g, '-'))
    .pipe(
      z
        .string()
        .min(LIMITS.category.min, `At least ${LIMITS.category.min} characters`)
        .max(LIMITS.category.max, `At most ${LIMITS.category.max} characters`),
    ),
  description: z
    .string()
    .trim()
    .min(LIMITS.description.min, `At least ${LIMITS.description.min} characters`)
    .max(LIMITS.description.max, `At most ${LIMITS.description.max} characters`),
  imageUrl: z
    .url({ protocol: /^https$/, error: 'Enter a full https:// image URL' })
    .max(LIMITS.imageUrl.max, 'URL is too long'),
});

export type ListingInput = z.infer<typeof listingSchema>;
