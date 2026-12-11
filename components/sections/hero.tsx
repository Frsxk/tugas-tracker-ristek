'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DeadlineBadge } from '@/components/ui/deadline-badge';
import { Icon } from '@/components/ui/icon';
import { api } from '@/lib/api';
import { byDeadline, daysUntil, describeDeadline } from '@/lib/deadline';
import { sampleTasks } from '@/lib/sample-data';
import { useAuth } from '@/lib/use-auth';
import type { Tugas } from '@/types';

export function HeroSection() {
  const { isLoggedIn, ready } = useAuth();
  const [tasks, setTasks] = useState<Tugas[] | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (isLoggedIn) {
      api.getTugas().then(setTasks).catch(() => setTasks([]));
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTasks(sampleTasks());
    }
  }, [ready, isLoggedIn]);

  const upcoming = tasks?.filter((t) => t.status !== 'COMPLETED').sort(byDeadline).slice(0, 4);

  return (
    <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
      <div className="enter">
        <h1 className="type-display-lg text-on-surface">
          Every tugas,
          <br />
          <span className="text-primary">counted down.</span>
        </h1>
        <p className="type-body-lg mt-6 max-w-lg text-on-surface-variant">
          Keep your courses, assignments and deadlines in one place. Each deadline shows as a countdown (H-3, H-1, Hari
          H) so you can see at a glance what needs you first.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          {isLoggedIn ? (
            <>
              <Link href="/task-tracker" className="btn btn-filled btn-lg">
                <Icon name="view_kanban" />
                Open your board
              </Link>
              <Link href="/task-management" className="btn btn-tonal btn-lg">
                <Icon name="add" />
                Add a task
              </Link>
            </>
          ) : (
            <>
              <Link href="/register" className="btn btn-filled btn-lg">
                Create an account
              </Link>
              <Link href="/login" className="btn btn-outlined btn-lg">
                Log in
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="enter-2 rounded-shape-xxl bg-surface-container p-3 sm:p-4">
        <div className="flex items-center justify-between px-3 pb-3 pt-2 sm:px-4">
          <h2 className="type-title-lg text-on-surface">Due next</h2>
          {ready && !isLoggedIn && (
            <span className="type-label-md rounded-shape-sm bg-surface-container-highest px-2 py-1 text-on-surface-variant">
              Sample
            </span>
          )}
        </div>

        {!upcoming ? (
          <ul aria-hidden="true" className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} className="h-[84px] animate-pulse rounded-shape-xl bg-surface-container-high" />
            ))}
          </ul>
        ) : upcoming.length === 0 ? (
          <div className="rounded-shape-xl bg-surface-container-lowest px-6 py-10 text-center">
            <p className="type-title-md text-on-surface">Nothing due</p>
            <p className="type-body-md mt-1 text-on-surface-variant">Add a task and its countdown appears here.</p>
            <Link href="/task-management" className="btn btn-tonal mt-5">
              Add a task
            </Link>
          </div>
        ) : (
          <ul className="space-y-2">
            {upcoming.map((task) => (
              <li
                key={task.id}
                className="flex items-center gap-4 rounded-shape-xl bg-surface-container-lowest p-3 pr-5"
              >
                <DeadlineBadge deadline={task.deadline} size={60} />
                <div className="min-w-0">
                  <p className="type-title-md truncate text-on-surface">{task.nama}</p>
                  <p className="type-body-md truncate text-on-surface-variant">
                    {task.mataKuliah?.nama ?? 'No course'} · {describeDeadline(daysUntil(task.deadline))}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
