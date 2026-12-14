'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { DeadlineBadge } from '@/components/ui/deadline-badge';
import { Dialog } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { LoadingIndicator } from '@/components/ui/loading-indicator';
import { PageHeader } from '@/components/ui/page-header';
import { SampleNotice } from '@/components/ui/sample-notice';
import { SelectField, TextArea, TextField } from '@/components/ui/text-field';
import { api } from '@/lib/api';
import { byDeadline, daysUntil, describeDeadline, endOfLocalDay, formatDate, STATUS_META, urgencyOf } from '@/lib/deadline';
import { sampleCourses, sampleTasks } from '@/lib/sample-data';
import { useAuth } from '@/lib/use-auth';
import type { MataKuliah, Tugas } from '@/types';

const taskSchema = z.object({
  nama: z.string().trim().min(3, 'Task name needs at least 3 characters.').max(200, 'Keep the task name under 200 characters.'),
  mataKuliahId: z.string().min(1, 'Choose the course this task belongs to.'),
  deadline: z.string().min(1, 'Pick a due date.'),
  deskripsi: z.string().max(1000, 'Keep the description under 1000 characters.').optional(),
});

const emptyForm = { nama: '', mataKuliahId: '', deadline: '', deskripsi: '' };

const GROUPS = [
  { key: 'late', title: 'Late' },
  { key: 'week', title: 'Due this week' },
  { key: 'later', title: 'Later' },
  { key: 'done', title: 'Done' },
] as const;

function groupOf(task: Tugas): (typeof GROUPS)[number]['key'] {
  const u = urgencyOf(daysUntil(task.deadline), task.status === 'COMPLETED');
  if (u === 'done' || u === 'late' || u === 'later') return u;
  return 'week';
}

export function TaskManagement() {
  const { isLoggedIn, ready } = useAuth();
  const [tasks, setTasks] = useState<Tugas[] | null>(null);
  const [courses, setCourses] = useState<MataKuliah[]>([]);
  const [filter, setFilter] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Tugas | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (isLoggedIn) {
      Promise.all([api.getTugas(), api.getMataKuliah()])
        .then(([t, c]) => {
          setTasks(t);
          setCourses(c);
        })
        .catch(() => {
          toast.error('Couldn’t load your tasks. Check your connection and refresh.');
          setTasks([]);
        });
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTasks(sampleTasks());
      setCourses(sampleCourses);
    }
  }, [ready, isLoggedIn]);

  const grouped = useMemo(() => {
    const visible = (tasks ?? []).filter((t) => !filter || t.mataKuliahId === filter).sort(byDeadline);
    return GROUPS.map((g) => ({ ...g, tasks: visible.filter((t) => groupOf(t) === g.key) })).filter(
      (g) => g.tasks.length > 0,
    );
  }, [tasks, filter]);

  const courseName = (task: Tugas) =>
    task.mataKuliah?.nama ?? courses.find((c) => c.id === task.mataKuliahId)?.nama ?? 'No course';

  const openDialog = () => {
    setFormError('');
    setDialogOpen(true);
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validation = taskSchema.safeParse(formData);
    if (!validation.success) {
      setFormError(validation.error.issues[0].message);
      return;
    }
    setSubmitting(true);
    try {
      const created: Tugas = await api.createTugas({
        ...validation.data,
        deadline: endOfLocalDay(validation.data.deadline),
        status: 'PENDING',
      });
      setTasks((prev) => [...(prev ?? []), created]);
      setFormData(emptyForm);
      setDialogOpen(false);
      toast(`Added ${created.nama}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Couldn’t add the task. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    const task = pendingDelete;
    if (!task) return;
    setPendingDelete(null);
    try {
      await api.deleteTugas(task.id);
      setTasks((prev) => (prev ?? []).filter((t) => t.id !== task.id));
      toast(`Deleted ${task.nama}`);
    } catch {
      toast.error('Couldn’t delete the task. Try again.');
    }
  };

  if (!tasks) return <LoadingIndicator label="Loading tasks" />;

  const open = tasks.filter((t) => t.status !== 'COMPLETED');
  const dueThisWeek = open.filter((t) => {
    const d = daysUntil(t.deadline);
    return d >= 0 && d <= 7;
  }).length;
  const late = open.filter((t) => daysUntil(t.deadline) < 0).length;
  const courseIds = new Set(tasks.map((t) => t.mataKuliahId));
  const filterCourses = courses.filter((c) => courseIds.has(c.id));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Tasks"
        summary={
          tasks.length === 0 ? (
            <p>Everything you need to hand in, sorted by what is due first.</p>
          ) : (
            <p>
              <span className="font-code font-semibold text-on-surface">{dueThisWeek}</span> due this week
              {late > 0 && (
                <>
                  {' '}
                  · <span className="font-code font-semibold text-error">{late}</span> late
                </>
              )}
            </p>
          )
        }
        action={
          isLoggedIn && (
            <button type="button" onClick={openDialog} className="btn btn-filled btn-lg hidden md:inline-flex">
              <Icon name="add" />
              New task
            </button>
          )
        }
      />

      {!isLoggedIn && <SampleNotice what="tasks" />}

      {filterCourses.length > 1 && (
        <div role="group" aria-label="Filter by course" className="enter-2 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <button type="button" aria-pressed={filter === null} onClick={() => setFilter(null)} className="chip">
            {filter === null && <span className="icon">check</span>}
            All courses
          </button>
          {filterCourses.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={filter === c.id}
              onClick={() => setFilter(filter === c.id ? null : c.id)}
              className="chip"
            >
              {filter === c.id && <span className="icon">check</span>}
              {c.nama}
            </button>
          ))}
        </div>
      )}

      {tasks.length === 0 ? (
        <div className="enter-2 flex flex-col items-center rounded-shape-xxl bg-surface-container-low px-6 py-16 text-center">
          <Icon name="checklist" size={40} className="text-on-surface-variant" />
          <h2 className="type-title-lg mt-4 text-on-surface">No tasks yet</h2>
          <p className="type-body-md mt-1 max-w-sm text-on-surface-variant">
            Add an assignment with its due date and the countdown starts.
          </p>
          <button type="button" onClick={openDialog} className="btn btn-filled mt-6">
            <Icon name="add" />
            Add your first task
          </button>
        </div>
      ) : (
        <div className="enter-2 space-y-8">
          {grouped.map((group) => (
            <section key={group.key} aria-labelledby={`group-${group.key}`}>
              <h2 id={`group-${group.key}`} className="type-title-lg mb-3 flex items-baseline gap-3 text-on-surface">
                {group.title}
                <span className="font-code text-sm font-medium text-on-surface-variant">{group.tasks.length}</span>
              </h2>
              {/* M3 Expressive segmented list: rounded ends, tight seams between rows. */}
              <ul className="flex flex-col gap-0.5">
                {group.tasks.map((task) => {
                  const status = STATUS_META[task.status];
                  const done = task.status === 'COMPLETED';
                  return (
                    <li
                      key={task.id}
                      className="flex items-center gap-4 rounded-shape-xs bg-surface-container-low py-3 pl-3 pr-2 first:rounded-t-shape-xl last:rounded-b-shape-xl sm:pl-4"
                    >
                      <DeadlineBadge deadline={task.deadline} done={done} size={52} />
                      <div className="min-w-0 flex-1">
                        <h3
                          className={`type-title-md truncate ${done ? 'text-on-surface-variant line-through decoration-outline' : 'text-on-surface'}`}
                        >
                          {task.nama}
                        </h3>
                        <p className="type-body-md truncate text-on-surface-variant">{courseName(task)}</p>
                        <p className="type-body-md mt-0.5 flex flex-wrap items-center gap-x-3 text-on-surface-variant sm:hidden">
                          <span>{formatDate(task.deadline)}</span>
                        </p>
                      </div>
                      <div className="hidden shrink-0 text-right sm:block">
                        <p className="type-label-lg text-on-surface">{formatDate(task.deadline)}</p>
                        <p className="type-body-md text-on-surface-variant">
                          {done ? 'Done' : describeDeadline(daysUntil(task.deadline))}
                        </p>
                      </div>
                      <span className="type-label-md hidden w-28 shrink-0 items-center gap-1.5 text-on-surface-variant lg:inline-flex">
                        <Icon name={status.icon} size={16} />
                        {status.label}
                      </span>
                      {isLoggedIn && (
                        <button
                          type="button"
                          onClick={() => setPendingDelete(task)}
                          className="icon-btn shrink-0"
                          aria-label={`Delete ${task.nama}`}
                          title="Delete"
                        >
                          <Icon name="delete" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {grouped.length === 0 && (
            <p className="type-body-md text-on-surface-variant">No tasks for this course.</p>
          )}
        </div>
      )}

      {isLoggedIn && (
        <button type="button" onClick={openDialog} className="fab fixed bottom-24 right-4 z-20 md:hidden">
          <Icon name="add" />
          New task
        </button>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="New task">
        {courses.length === 0 ? (
          <div>
            <p className="type-body-md text-on-surface-variant">
              Tasks belong to a course. Add a course first, then come back to add its tasks.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setDialogOpen(false)} className="btn btn-text">
                Cancel
              </button>
              <Link href="/course-management" className="btn btn-filled">
                Add a course
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <TextField
              id="task-name"
              label="Task name"
              required
              autoFocus
              value={formData.nama}
              onChange={(e) => setFormData((p) => ({ ...p, nama: e.target.value }))}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField
                id="task-course"
                label="Course"
                required
                value={formData.mataKuliahId}
                onChange={(e) => setFormData((p) => ({ ...p, mataKuliahId: e.target.value }))}
              >
                <option value="" disabled>
                  Choose a course
                </option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nama}
                  </option>
                ))}
              </SelectField>
              <TextField
                id="task-deadline"
                label="Due date"
                type="date"
                required
                value={formData.deadline}
                onChange={(e) => setFormData((p) => ({ ...p, deadline: e.target.value }))}
              />
            </div>
            <TextArea
              id="task-description"
              label="Notes (optional)"
              rows={3}
              value={formData.deskripsi}
              onChange={(e) => setFormData((p) => ({ ...p, deskripsi: e.target.value }))}
            />
            {formError && (
              <p role="alert" className="type-body-md flex items-center gap-2 text-error">
                <Icon name="error" size={18} />
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDialogOpen(false)} className="btn btn-text">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn btn-filled">
                {submitting ? 'Adding…' : 'Add task'}
              </button>
            </div>
          </form>
        )}
      </Dialog>

      <Dialog
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        icon="delete"
        title="Delete this task?"
        description={pendingDelete ? `“${pendingDelete.nama}” will be removed for good.` : undefined}
      >
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setPendingDelete(null)} className="btn btn-text">
            Cancel
          </button>
          <button type="button" onClick={confirmDelete} className="btn btn-danger">
            Delete
          </button>
        </div>
      </Dialog>
    </div>
  );
}
