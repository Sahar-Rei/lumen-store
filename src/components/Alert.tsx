import { CircleAlert, Info, X } from 'lucide-react';
import type { ReactNode } from 'react';

const tones = {
  error: 'border-red-200 bg-red-50 text-red-800',
  info: 'border-blue-200 bg-blue-50 text-blue-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
};

interface AlertProps {
  tone: keyof typeof tones;
  children: ReactNode;
  className?: string;
  onDismiss?: () => void;
}

export function Alert({ tone, children, className = '', onDismiss }: AlertProps) {
  const Icon = tone === 'info' ? Info : CircleAlert;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${tones[tone]} ${className}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="flex-1">{children}</div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss">
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
