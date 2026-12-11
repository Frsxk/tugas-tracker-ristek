interface WavyProgressProps {
  value: number;
  max: number;
  label: string;
}

/** M3 Expressive linear progress: wavy for the finished part, flat for the rest. */
export function WavyProgress({ value, max, label }: WavyProgressProps) {
  const ratio = max === 0 ? 0 : Math.min(1, value / max);
  const pct = ratio * 100;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className="flex h-3 w-full items-center gap-1.5"
    >
      {ratio > 0 && <div className="wave-track shrink-0" style={{ width: ratio === 1 ? '100%' : `calc(${pct}% - 6px)` }} />}
      {ratio < 1 && (
        <div className="relative h-1 flex-1 rounded-full bg-secondary-container">
          <span className="absolute right-0 top-1/2 h-1 w-1 -translate-y-1/2 rounded-full bg-primary" />
        </div>
      )}
    </div>
  );
}
