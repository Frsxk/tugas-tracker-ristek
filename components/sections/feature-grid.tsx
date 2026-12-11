import Link from 'next/link';
import { Icon } from '@/components/ui/icon';

export interface FeatureInfo {
  title: string;
  description: string;
  icon: string;
  /** Leave out for features that are not built yet. */
  href?: string;
}

export function FeatureGrid({ features }: { features: FeatureInfo[] }) {
  const ready = features.filter((f) => f.href);
  const planned = features.filter((f) => !f.href);

  return (
    <section aria-labelledby="tools-title">
      <h2 id="tools-title" className="type-headline-lg text-on-surface">
        Everything for the semester
      </h2>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ready.map((feature) => (
          <li key={feature.title}>
            <Link
              href={feature.href!}
              className="state-layer group flex h-full flex-col rounded-shape-xl bg-surface-container p-6 text-on-surface transition-[border-radius] duration-500 ease-[var(--ease-spring)] hover:rounded-shape-xxl"
            >
              <span className="grid h-14 w-14 place-items-center rounded-shape-lg bg-primary-container text-on-primary-container">
                <Icon name={feature.icon} />
              </span>
              <h3 className="type-title-lg mt-6">{feature.title}</h3>
              <p className="type-body-md mt-2 text-on-surface-variant">{feature.description}</p>
              <span className="type-label-lg mt-auto inline-flex items-center gap-1 pt-6 text-primary">
                Open {feature.title.toLowerCase()}
                <Icon name="arrow_forward" size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {planned.length > 0 && (
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <p className="type-label-lg text-on-surface-variant">Coming later</p>
          <ul className="flex flex-wrap gap-2">
            {planned.map((feature) => (
              <li
                key={feature.title}
                title={feature.description}
                className="type-label-lg inline-flex h-8 items-center gap-2 rounded-shape-sm border border-dashed border-outline px-3 text-on-surface-variant"
              >
                <Icon name={feature.icon} size={18} />
                {feature.title}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
