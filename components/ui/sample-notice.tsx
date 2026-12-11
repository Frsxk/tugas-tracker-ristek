import Link from 'next/link';
import { Icon } from '@/components/ui/icon';

/** Shown above sample data when nobody is logged in. */
export function SampleNotice({ what }: { what: string }) {
  return (
    <div className="flex flex-col gap-3 rounded-shape-lg bg-surface-container-low p-4 sm:flex-row sm:items-center sm:justify-between sm:py-3 sm:pl-5 sm:pr-3">
      <p className="type-body-md flex items-center gap-3 text-on-surface-variant">
        <Icon name="visibility" className="text-on-surface-variant" size={20} />
        You&apos;re looking at sample {what}. Log in to see and edit your own.
      </p>
      <Link href="/login" className="btn btn-text -ml-2 self-start sm:ml-0 sm:self-auto">
        Log in
      </Link>
    </div>
  );
}
