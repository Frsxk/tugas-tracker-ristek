import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  summary?: ReactNode;
  action?: ReactNode;
}

export function PageHeader({ title, summary, action }: PageHeaderProps) {
  return (
    <header className="enter flex flex-col gap-6 pt-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="type-display-sm text-on-surface">{title}</h1>
        {summary && <div className="type-body-lg mt-3 text-on-surface-variant">{summary}</div>}
      </div>
      {action}
    </header>
  );
}
