import { Shape, type ShapeName } from '@/components/ui/shape';
import { countdownLabel, daysUntil, describeDeadline, urgencyOf, type Urgency } from '@/lib/deadline';

export const URGENCY_STYLE: Record<Urgency, { shape: ShapeName; fill: string; text: string; spin?: boolean }> = {
  later: { shape: 'circle', fill: 'fill-surface-container-highest', text: 'text-on-surface-variant' },
  week: { shape: 'cookie', fill: 'fill-tertiary-container', text: 'text-on-tertiary-container' },
  soon: { shape: 'sunny', fill: 'fill-highlight-container', text: 'text-on-highlight-container' },
  today: { shape: 'burst', fill: 'fill-error-container', text: 'text-on-error-container', spin: true },
  late: { shape: 'burst', fill: 'fill-error', text: 'text-on-error', spin: true },
  done: { shape: 'clover', fill: 'fill-primary-container', text: 'text-on-primary-container' },
};

interface DeadlineBadgeProps {
  deadline: string;
  done?: boolean;
  size?: number;
  className?: string;
}

/** A deadline drawn as a shape that sharpens as the day gets closer. */
export function DeadlineBadge({ deadline, done = false, size = 56, className }: DeadlineBadgeProps) {
  const days = daysUntil(deadline);
  return <UrgencyShape urgency={urgencyOf(days, done)} days={days} size={size} className={className} />;
}

interface UrgencyShapeProps {
  urgency: Urgency;
  days: number;
  size?: number;
  className?: string;
}

export function UrgencyShape({ urgency, days, size = 56, className }: UrgencyShapeProps) {
  const style = URGENCY_STYLE[urgency];
  const label = countdownLabel(days);
  const fontSize = Math.round(size * (label.length > 4 ? 0.2 : 0.25));

  return (
    <span role="img" aria-label={describeDeadline(days, urgency === 'done')} className={className}>
      <Shape shape={style.shape} size={size} fill={style.fill} spin={style.spin}>
        {urgency === 'done' ? (
          <span className={`icon icon-filled ${style.text}`} style={{ fontSize: size * 0.42 }}>
            check
          </span>
        ) : (
          <span
            className={`font-code font-semibold tabular-nums tracking-tight ${style.text}`}
            style={{ fontSize }}
          >
            {label}
          </span>
        )}
      </Shape>
    </span>
  );
}
