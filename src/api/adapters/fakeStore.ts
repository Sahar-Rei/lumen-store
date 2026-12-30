import { z } from 'zod';
import { fetchJson } from '../fetchJson';
import type { CatalogAdapter } from '../types';

const responseSchema = z.array(
  z.object({
    id: z.number(),
    title: z.string(),
    price: z.number(),
    category: z.string(),
    description: z.string().catch(''),
    image: z.string().catch(''),
  }),
);

export const fakeStoreAdapter: CatalogAdapter = {
  id: 'fakestore',
  label: 'Fake Store API',
  async fetchProducts(signal) {
    const items = responseSchema.parse(await fetchJson('https://fakestoreapi.com/products', signal));
    return items.map((item) => ({
      id: `fakestore_${item.id}`,
      title: item.title,
      price: item.price,
      category: item.category.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      // The API has no stock field; derive a stable value so it survives reloads.
      stock: 5 + ((item.id * 7) % 40),
      description: item.description,
      imageUrl: item.image,
    }));
  },
};
