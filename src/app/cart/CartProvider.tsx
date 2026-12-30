import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { z } from 'zod';
import { useCatalog } from '../../api/CatalogProvider';
import { useAuth } from '../../auth/AuthProvider';
import { MAX_ORDER_LINES, type OrderItem } from '../../firestore/orders';
import { calculateTotal } from '../../payments/money';
import { MAX_QUANTITY, resolveCartLines, type CartEntry, type CartLine } from './cartLines';

const STORAGE_KEY = 'lumen.cart.v1';

const storedSchema = z.array(
  z.object({ productId: z.string(), quantity: z.number().int().min(1).max(MAX_QUANTITY) }),
);

function parseCart(raw: string | null): CartEntry[] {
  if (!raw) return [];
  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.slice(0, MAX_ORDER_LINES) : [];
  } catch {
    return [];
  }
}

function readCart(): CartEntry[] {
  try {
    return parseCart(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

interface CartContextValue {
  lines: CartLine[];
  /** Purchasable lines, shaped for an order. */
  orderItems: OrderItem[];
  count: number;
  total: number;
  hasUnavailable: boolean;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  add: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<CartEntry[]>(readCart);
  const [isOpen, setOpen] = useState(false);
  const { products, loading, storeError } = useCatalog();
  const { user, status } = useAuth();
  const previousUid = useRef<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Private mode or full storage: the cart still works for this visit.
    }
  }, [entries]);

  // Keep several open tabs consistent, e.g. after checking out in one of them.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      const next = parseCart(event.newValue);
      setEntries((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Don't hand one account's cart to the next person on a shared device.
  useEffect(() => {
    if (status === 'loading') return;
    const uid = user?.uid ?? null;
    if (previousUid.current && previousUid.current !== uid) setEntries([]);
    previousUid.current = uid;
  }, [user, status]);

  const add = useCallback((productId: string) => {
    setEntries((current) => {
      const existing = current.find((entry) => entry.productId === productId);
      if (existing) {
        return current.map((entry) =>
          entry.productId === productId
            ? { ...entry, quantity: Math.min(entry.quantity + 1, MAX_QUANTITY) }
            : entry,
        );
      }
      if (current.length >= MAX_ORDER_LINES) return current;
      return [...current, { productId, quantity: 1 }];
    });
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setEntries((current) =>
      current.map((entry) =>
        entry.productId === productId
          ? { ...entry, quantity: Math.max(1, Math.min(quantity, MAX_QUANTITY)) }
          : entry,
      ),
    );
  }, []);

  const remove = useCallback((productId: string) => {
    setEntries((current) => current.filter((entry) => entry.productId !== productId));
  }, []);

  const clear = useCallback(() => setEntries([]), []);
  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);

  const value = useMemo<CartContextValue>(() => {
    // Until the catalog is known, an item can't be called unavailable.
    const lines = loading || storeError ? [] : resolveCartLines(entries, products);
    const orderItems: OrderItem[] = lines.flatMap((line) =>
      line.product && line.available
        ? [
            {
              productId: line.productId,
              title: line.product.title,
              price: line.product.price,
              quantity: line.quantity,
              imageUrl: line.product.imageUrl,
            },
          ]
        : [],
    );
    return {
      lines,
      orderItems,
      count: entries.reduce((sum, entry) => sum + entry.quantity, 0),
      total: calculateTotal(orderItems),
      hasUnavailable: lines.some((line) => !line.available),
      isOpen,
      open,
      close,
      add,
      setQuantity,
      remove,
      clear,
    };
  }, [entries, products, loading, storeError, isOpen, open, close, add, setQuantity, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}
