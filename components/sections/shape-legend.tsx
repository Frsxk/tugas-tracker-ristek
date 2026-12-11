'use client';

import { useId, useState } from 'react';
import { UrgencyShape } from '@/components/ui/deadline-badge';
import { countdownLabel, describeDeadline, urgencyOf, type Urgency } from '@/lib/deadline';

const TIERS: { urgency: Urgency; range: string; name: string; example: number }[] = [
  { urgency: 'later', range: 'H-8 or more', name: 'Plenty of time', example: 10 },
  { urgency: 'week', range: 'H-3 to H-7', name: 'Due this week', example: 5 },
  { urgency: 'soon', range: 'H-1, H-2', name: 'Almost due', example: 1 },
  { urgency: 'today', range: 'Hari H', name: 'Due today', example: 0 },
  { urgency: 'late', range: 'H+1 onwards', name: 'Late', example: -2 },
  { urgency: 'done', range: 'Any day', name: 'Done', example: 3 },
];

/** Explains the shape language with a slider that morphs one big shape. */
export function ShapeLegend() {
  const [days, setDays] = useState(5);
  const [done, setDone] = useState(false);
  const sliderId = useId();
  const current = urgencyOf(days, done);

  return (
    <section aria-labelledby="legend-title" className="rounded-shape-xxl bg-surface-container-low p-6 sm:p-10">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-center">
        <div>
          <h2 id="legend-title" className="type-headline-lg text-on-surface">
            Read a deadline by its shape
          </h2>
          <p className="type-body-lg mt-3 max-w-md text-on-surface-variant">
            The closer a deadline gets, the sharper its shape. Drag the slider to bring one closer.
          </p>

          <div className="mt-8 flex items-center gap-6 sm:gap-8">
            <UrgencyShape urgency={current} days={days} size={132} />
            <div className="min-w-0">
              <p aria-live="polite" className="type-headline-sm text-on-surface">
                {TIERS.find((t) => t.urgency === current)?.name}
              </p>
              <p className="type-body-md mt-1 text-on-surface-variant">
                {done ? `Finished at ${countdownLabel(days)}` : describeDeadline(days)}
              </p>
            </div>
          </div>

          <div className="mt-8 max-w-sm">
            <label htmlFor={sliderId} className="type-label-lg text-on-surface-variant">
              Days until the deadline
            </label>
            <input
              id={sliderId}
              type="range"
              min={-3}
              max={14}
              step={1}
              value={days}
              onChange={(e) => {
                setDays(Number(e.target.value));
                setDone(false);
              }}
              aria-valuetext={describeDeadline(days)}
              className="mt-3 h-11 w-full cursor-pointer accent-[var(--md-primary)]"
            />
            <button
              type="button"
              aria-pressed={done}
              onClick={() => setDone((d) => !d)}
              className="chip mt-3"
            >
              {done && <span className="icon">check</span>}
              Mark as done
            </button>
          </div>
        </div>

        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {TIERS.map((tier) => {
            const active = tier.urgency === current;
            return (
              <li
                key={tier.urgency}
                className={`flex flex-col items-start gap-3 rounded-shape-xl p-4 transition-colors duration-300 ${
                  active ? 'bg-surface-container-lowest shadow-[0_1px_3px_rgb(0_0_0/0.12)]' : ''
                }`}
              >
                <UrgencyShape urgency={tier.urgency} days={tier.example} size={52} />
                <div>
                  <p className="type-title-md text-on-surface">{tier.name}</p>
                  <p className="mt-0.5 font-code text-xs text-on-surface-variant">{tier.range}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
