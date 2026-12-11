'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DeadlineBadge } from '@/components/ui/deadline-badge';
import { Icon } from '@/components/ui/icon';
import { LoadingIndicator } from '@/components/ui/loading-indicator';
import { PageHeader } from '@/components/ui/page-header';
import { SampleNotice } from '@/components/ui/sample-notice';
import { WavyProgress } from '@/components/ui/wavy-progress';
import { api } from '@/lib/api';
import { byDeadline, formatDate, STATUS_META, STATUS_ORDER, type Status } from '@/lib/deadline';
import { sampleTasks } from '@/lib/sample-data';
import { useAuth } from '@/lib/use-auth';
import type { Tugas } from '@/types';

/** The moves each lane offers, named for what they do to the task. */
const MOVES: Record<Status, { to: Status; label: string; icon: string; primary?: boolean }[]> = {
  PENDING: [{ to: 'IN_PROGRESS', label: 'Start', icon: 'play_arrow', primary: true }],
  IN_PROGRESS: [
    { to: 'PENDING', label: 'Not started', icon: 'undo' },
    { to: 'COMPLETED', label: 'Done', icon: 'check', primary: true },
  ],
  COMPLETED: [{ to: 'IN_PROGRESS', label: 'Reopen', icon: 'undo' }],
};

export function TaskTracker() {
  const { isLoggedIn, ready } = useAuth();
  const [tasks, setTasks] = useState<Tugas[] | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (isLoggedIn) {
      api
        .getTugas()
        .then(setTasks)
        .catch(() => {
          toast.error('Couldn’t load your board. Check your connection and refresh.');
          setTasks([]);
        });
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTasks(sampleTasks());
    }
  }, [ready, isLoggedIn]);

  const move = async (task: Tugas, to: Status) => {
    const from = task.status;
    setTasks((prev) => (prev ?? []).map((t) => (t.id === task.id ? { ...t, status: to } : t)));
    // Sample tasks move locally so visitors can try the board.
    if (!isLoggedIn) return;
    try {
      await api.updateTugas(task.id, { status: to });
    } catch {
      setTasks((prev) => (prev ?? []).map((t) => (t.id === task.id ? { ...t, status: from } : t)));
      toast.error(`Couldn’t move “${task.nama}”. Try again.`);
    }
  };

  if (!tasks) return <LoadingIndicator label="Loading your board" />;

  const done = tasks.filter((t) => t.status === 'COMPLETED').length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Board"
        summary={
          tasks.length === 0 ? (
            <p>Add tasks and move them along as you work.</p>
          ) : (
            <div className="max-w-md">
              <p>
                <span className="font-code font-semibold text-on-surface">{done}</span> of{' '}
                <span className="font-code font-semibold text-on-surface">{tasks.length}</span> tasks done
              </p>
              <div className="mt-3">
                <WavyProgress value={done} max={tasks.length} label="Tasks done" />
              </div>
            </div>
          )
        }
      />

      {!isLoggedIn && <SampleNotice what="tasks. Moving them here won’t be saved" />}

      <div className="enter-2 grid items-start gap-4 md:grid-cols-3">
        {STATUS_ORDER.map((status) => {
          const meta = STATUS_META[status];
          const laneTasks = tasks.filter((t) => t.status === status).sort(byDeadline);
          return (
            <section
              key={status}
              aria-labelledby={`lane-${status}`}
              className="rounded-shape-xl bg-surface-container-low p-2"
            >
              <h2 id={`lane-${status}`} className="flex items-center gap-2 px-3 pb-3 pt-3 text-on-surface">
                <Icon name={meta.icon} size={20} className="text-on-surface-variant" />
                <span className="type-title-md">{meta.label}</span>
                <span className="ml-auto font-code text-sm text-on-surface-variant">{laneTasks.length}</span>
              </h2>

              {laneTasks.length === 0 ? (
                <p className="type-body-md rounded-shape-lg border border-dashed border-outline-variant px-4 py-8 text-center text-on-surface-variant">
                  Nothing here
                </p>
              ) : (
                <ul className="space-y-2">
                  {laneTasks.map((task) => (
                    <li key={task.id} className="rounded-shape-lg bg-surface-container-lowest p-4">
                      <div className="flex gap-3">
                        <DeadlineBadge deadline={task.deadline} done={status === 'COMPLETED'} size={48} />
                        <div className="min-w-0 flex-1">
                          <h3 className="type-title-md text-on-surface">{task.nama}</h3>
                          <p className="type-body-md text-on-surface-variant">
                            {task.mataKuliah?.nama ?? 'No course'}
                          </p>
                          <p className="type-body-md text-on-surface-variant">{formatDate(task.deadline)}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex justify-end gap-1">
                        {MOVES[status].map((m) => (
                          <button
                            key={m.to}
                            type="button"
                            onClick={() => move(task, m.to)}
                            aria-label={`${m.label}: ${task.nama}`}
                            className={`btn h-9 px-3.5 text-sm ${m.primary ? 'btn-tonal' : 'btn-text'}`}
                          >
                            <Icon name={m.icon} size={18} />
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
