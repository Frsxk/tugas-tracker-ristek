'use client';

import { Shape } from '@/components/ui/shape';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-8 text-center">
      <Shape shape="sunny" size={120} fill="fill-error-container">
        <span aria-hidden="true" className="icon text-on-error-container" style={{ fontSize: 44 }}>
          priority_high
        </span>
      </Shape>
      <div>
        <h1 className="type-headline-lg text-on-surface">This page didn’t load</h1>
        <p className="type-body-lg mt-2 max-w-md text-on-surface-variant">
          {error.message || 'Something went wrong while loading it.'} Try again, and if it keeps happening, refresh the page.
        </p>
      </div>
      <button type="button" onClick={reset} className="btn btn-filled btn-lg">
        Try again
      </button>
    </div>
  );
}
