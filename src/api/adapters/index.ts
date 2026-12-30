import { catalogProvider } from '../../app/env';
import type { CatalogAdapter } from '../types';
import { dummyJsonAdapter } from './dummyJson';
import { fakeStoreAdapter } from './fakeStore';

const adapters: Record<typeof catalogProvider, CatalogAdapter> = {
  dummyjson: dummyJsonAdapter,
  fakestore: fakeStoreAdapter,
};

/** Swap the base catalog with VITE_CATALOG_PROVIDER, or register a new adapter here. */
export const catalogAdapter = adapters[catalogProvider];
