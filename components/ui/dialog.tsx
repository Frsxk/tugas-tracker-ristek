'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon } from '@/components/ui/icon';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  icon?: string;
  description?: string;
  children: ReactNode;
}

/** MD3 basic dialog on top of the native <dialog>, which handles focus and Escape. */
export function Dialog({ open, onClose, title, icon, description, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="p-6">
        <div className={icon ? 'flex flex-col items-center text-center' : ''}>
          {icon && <Icon name={icon} className="mb-4 text-secondary" />}
          <h2 id={titleId} className="type-headline-sm text-on-surface">
            {title}
          </h2>
          {description && <p className="type-body-md mt-4 text-on-surface-variant">{description}</p>}
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </dialog>
  );
}
