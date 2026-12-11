import type { ReactNode } from 'react';
import { UrgencyShape } from '@/components/ui/deadline-badge';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

/** Two-pane layout for log in and sign up. The art pane hides on small screens. */
export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="enter mx-auto grid max-w-5xl overflow-hidden rounded-shape-xxl bg-surface-container-low md:grid-cols-2">
      <div className="relative hidden min-h-[560px] overflow-hidden bg-primary md:block" aria-hidden="true">
        <div className="absolute left-[12%] top-[14%] -rotate-6">
          <UrgencyShape urgency="week" days={7} size={120} />
        </div>
        <div className="absolute right-[14%] top-[34%] rotate-12">
          <UrgencyShape urgency="soon" days={1} size={140} />
        </div>
        <div className="absolute bottom-[18%] left-[22%]">
          <UrgencyShape urgency="done" days={0} size={170} />
        </div>
        <p className="type-headline-sm absolute inset-x-8 bottom-8 text-on-primary">From H-7 to done.</p>
      </div>

      <div className="px-6 py-10 sm:px-12 sm:py-14" style={{ ['--field-bg' as string]: 'var(--md-surface-container-low)' }}>
        <h1 className="type-headline-lg text-on-surface">{title}</h1>
        <p className="type-body-lg mt-2 text-on-surface-variant">{subtitle}</p>
        <div className="mt-8">{children}</div>
        <div className="type-body-md mt-8 text-on-surface-variant">{footer}</div>
      </div>
    </div>
  );
}
