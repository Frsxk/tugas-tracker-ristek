'use client';

import { useEffect, useState } from 'react';
import { Shape, type ShapeName } from '@/components/ui/shape';

const SEQUENCE: ShapeName[] = ['sunny', 'clover', 'cookie', 'burst'];

/** M3 Expressive loading indicator: a shape that keeps morphing while it turns. */
export function LoadingIndicator({ label = 'Loading' }: { label?: string }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % SEQUENCE.length), 650);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div role="status" className="flex flex-col items-center gap-4 py-20">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-secondary-container">
        <span
          className="grid place-items-center transition-transform duration-[650ms] ease-[var(--ease-spring)]"
          style={{ transform: `rotate(${step * 140}deg)` }}
        >
          <Shape shape={SEQUENCE[step]} size={38} fill="fill-primary" />
        </span>
      </span>
      <span className="type-body-md text-on-surface-variant">{label}…</span>
    </div>
  );
}
