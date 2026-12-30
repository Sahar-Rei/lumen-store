import type { ReactNode } from 'react';
import type { Product } from '../api/types';

const tones = {
  blue: 'bg-blue-50 text-blue-700 ring-blue-200',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  zinc: 'bg-zinc-100 text-zinc-700 ring-zinc-200',
};

export type PillTone = keyof typeof tones;

export function Pill({ tone = 'zinc', children }: { tone?: PillTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ring-1 ring-inset ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

const sources = {
  api: { label: 'API', tone: 'blue' },
  seller: { label: 'Seller', tone: 'violet' },
  store: { label: 'Store', tone: 'zinc' },
} as const;

export function ProductBadges({ product }: { product: Product }) {
  const source = sources[product.source];
  return (
    <div className="flex flex-wrap gap-1.5">
      <Pill tone={source.tone}>{source.label}</Pill>
      {product.edited && <Pill tone="amber">Edited</Pill>}
      <StockPill stock={product.stock} />
    </div>
  );
}

export function StockPill({ stock }: { stock: number }) {
  if (stock === 0) return <Pill tone="red">Out of stock</Pill>;
  if (stock <= 5) return <Pill tone="amber">Only {stock} left</Pill>;
  return <Pill tone="green">In Stock</Pill>;
}
