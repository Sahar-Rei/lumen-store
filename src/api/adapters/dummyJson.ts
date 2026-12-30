import { z } from 'zod';
import { fetchJson } from '../fetchJson';
import type { CatalogAdapter } from '../types';

const responseSchema = z.object({
  products: z.array(
    z.object({
      id: z.number(),
      title: z.string(),
      price: z.number(),
      category: z.string(),
      stock: z.number().int().nonnegative().catch(0),
      description: z.string().catch(''),
      thumbnail: z.string().catch(''),
    }),
  ),
});

export const dummyJsonAdapter: CatalogAdapter = {
  id: 'dummyjson',
  label: 'DummyJSON',
  async fetchProducts(signal) {
    const url =
      'https://dummyjson.com/products?limit=100&select=title,price,category,stock,description,thumbnail';
    const data = responseSchema.parse(await fetchJson(url, signal));
    return data.products.map((item) => ({
      // Provider-prefixed, so overrides never attach to another provider's item.
      id: `dummyjson_${item.id}`,
      title: item.title,
      price: item.price,
      category: item.category,
      stock: item.stock,
      description: item.description,
      imageUrl: item.thumbnail,
    }));
  },
};
