import type { CSSProperties, ReactNode } from 'react';

/**
 * M3 Expressive shapes drawn as polar curves:
 *   r(θ) = 1 − a + 2a·|cos(kθ/2)|^p
 * k = number of lobes, a = lobe depth, p < 1 gives soft lobes with pinched
 * valleys (cookie, clover), p > 1 gives pointed lobes (sunny, burst).
 * Every path has the same number of points, so CSS can morph between them.
 */
export type ShapeName = 'circle' | 'cookie' | 'sunny' | 'burst' | 'clover';

const SPECS: Record<ShapeName, { k: number; a: number; p: number }> = {
  circle: { k: 8, a: 0, p: 1 },
  cookie: { k: 9, a: 0.065, p: 0.7 },
  sunny: { k: 8, a: 0.11, p: 1.5 },
  burst: { k: 12, a: 0.16, p: 2.6 },
  clover: { k: 4, a: 0.2, p: 0.55 },
};

const POINTS = 144;
const cache = new Map<ShapeName, string>();

export function shapePath(name: ShapeName): string {
  const hit = cache.get(name);
  if (hit) return hit;
  const { k, a, p } = SPECS[name];
  const scale = 49 / (1 + a);
  let d = '';
  for (let i = 0; i < POINTS; i++) {
    const t = (i / POINTS) * Math.PI * 2 - Math.PI / 2;
    const r = (1 - a + 2 * a * Math.abs(Math.cos((k * (t + Math.PI / 2)) / 2)) ** p) * scale;
    const x = (50 + r * Math.cos(t)).toFixed(2);
    const y = (50 + r * Math.sin(t)).toFixed(2);
    d += `${i === 0 ? 'M' : 'L'}${x} ${y}`;
  }
  d += 'Z';
  cache.set(name, d);
  return d;
}

interface ShapeProps {
  shape: ShapeName;
  size: number;
  /** Tailwind fill-* class for the shape. */
  fill: string;
  spin?: boolean;
  className?: string;
  children?: ReactNode;
}

export function Shape({ shape, size, fill, spin, className = '', children }: ShapeProps) {
  const d = shapePath(shape);
  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="deadline-shape absolute inset-0 h-full w-full overflow-visible"
        data-spin={spin ? 'true' : undefined}
      >
        {/* The attribute serves browsers without CSS `d`; the style lets it animate. */}
        <path d={d} className={fill} style={{ d: `path("${d}")` } as CSSProperties} />
      </svg>
      {children != null && <span className="relative leading-none">{children}</span>}
    </span>
  );
}
