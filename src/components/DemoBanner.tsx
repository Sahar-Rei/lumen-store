import { FlaskConical } from 'lucide-react';

export function DemoBanner() {
  return (
    <p className="flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-xs font-semibold tracking-wide text-amber-900">
      <FlaskConical className="size-4 shrink-0" aria-hidden />
      DEMO / MVP PAYMENT — NO REAL CHARGE
    </p>
  );
}
