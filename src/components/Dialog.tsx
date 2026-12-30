import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  variant?: 'modal' | 'drawer';
  size?: 'sm' | 'lg';
}

const layouts = {
  modal: 'm-auto max-h-[90dvh] w-[calc(100%-2rem)] rounded-xl border border-line shadow-xl',
  drawer: 'my-0 mr-0 ml-auto h-dvh max-h-dvh w-full max-w-md border-l border-line shadow-xl',
};

/** Native <dialog>: focus trapping, Escape and focus restore come from the browser. */
export function Dialog({ open, onClose, title, children, footer, variant = 'modal', size = 'lg' }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Set when a press starts on the backdrop, so a drag that ends there doesn't close a form.
  const pressedBackdrop = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const width = variant === 'modal' ? (size === 'sm' ? 'max-w-md' : 'max-w-2xl') : '';

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={`bg-white p-0 text-ink ${layouts[variant]} ${width}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (open) onClose();
      }}
      onMouseDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        // Clicks on the backdrop report the dialog itself as the target.
        if (pressedBackdrop.current && event.target === event.currentTarget) onClose();
      }}
    >
      {open && (
        <div className={`flex flex-col ${variant === 'drawer' ? 'h-full' : 'max-h-[90dvh]'}`}>
          <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
            <h2 id={titleId} className="text-base font-semibold">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-1.5 text-muted hover:bg-soft hover:text-ink"
            >
              <X className="size-5" aria-hidden />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
          {footer && <footer className="border-t border-line px-5 py-4">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
