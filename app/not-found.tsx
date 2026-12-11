import Link from 'next/link';
import { Shape } from '@/components/ui/shape';

export default function NotFound() {
  return (
    <div className="enter flex min-h-[60vh] flex-col items-center justify-center gap-8 text-center">
      <Shape shape="burst" size={180} fill="fill-error-container" spin>
        <span className="font-code text-3xl font-semibold text-on-error-container">H+404</span>
      </Shape>
      <div>
        <h1 className="type-headline-lg text-on-surface">This page is long past due</h1>
        <p className="type-body-lg mt-2 text-on-surface-variant">The address may be mistyped, or the page was moved.</p>
      </div>
      <Link href="/" className="btn btn-filled btn-lg">
        Back to home
      </Link>
    </div>
  );
}
