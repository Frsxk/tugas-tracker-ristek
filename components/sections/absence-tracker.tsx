'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Dialog } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { LoadingIndicator } from '@/components/ui/loading-indicator';
import { PageHeader } from '@/components/ui/page-header';
import { SampleNotice } from '@/components/ui/sample-notice';
import { TextField } from '@/components/ui/text-field';
import { api } from '@/lib/api';
import {
  allowedAbsences,
  countStates,
  courseSettings,
  detailText,
  MAX_PERTEMUAN,
  meetingLabel,
  sampleAttendance,
  STATE_LABEL,
  STATUS_LABEL,
  STATUS_ORDER,
  summarizeAttendance,
  usedText,
  type AttendanceSummary,
  type LimitState,
} from '@/lib/attendance';
import { sampleCourses } from '@/lib/sample-data';
import { useAuth } from '@/lib/use-auth';
import type { Kehadiran, MataKuliah, StatusKehadiran } from '@/types';

type Brush = StatusKehadiran | 'CLEAR';

const STATUS_ICON: Record<StatusKehadiran, string> = {
  HADIR: 'check',
  IZIN: 'mail',
  SAKIT: 'medical_services',
  ALPA: 'close',
};

/** Colors for a square. Each recorded status also carries its own icon, so color is never the only cue. */
const SQUARE_STYLE: Record<StatusKehadiran | 'NONE', string> = {
  HADIR: 'border-transparent bg-primary text-on-primary',
  IZIN: 'border-on-tertiary-container/30 bg-tertiary-container text-on-tertiary-container',
  SAKIT: 'border-on-highlight-container/30 bg-highlight-container text-on-highlight-container',
  ALPA: 'border-transparent bg-error text-on-error',
  NONE: 'border-outline bg-surface-container-highest text-on-surface-variant',
};

const STATE_STYLE: Record<LimitState, { icon: string; className: string }> = {
  safe: { icon: 'check_circle', className: 'bg-primary-container text-on-primary-container' },
  limit: { icon: 'warning', className: 'bg-highlight-container text-on-highlight-container' },
  over: { icon: 'error', className: 'bg-error-container text-on-error-container' },
};

const settingsSchema = z.object({
  totalPertemuan: z
    .number('Enter the number of pertemuan, from 1 to 32.')
    .int('Pertemuan must be a whole number.')
    .min(1, 'Pertemuan must be between 1 and 32.')
    .max(MAX_PERTEMUAN, 'Pertemuan must be between 1 and 32.'),
  minKehadiran: z
    .number('Enter the minimum attendance, from 0 to 100.')
    .int('Minimum attendance must be a whole percent.')
    .min(0, 'Minimum attendance must be between 0 and 100.')
    .max(100, 'Minimum attendance must be between 0 and 100.'),
});

const meetingKey = (courseId: string, pertemuanKe: number) => `${courseId}:${pertemuanKe}`;

const numberOrNaN = (value: string) => (value.trim() === '' ? NaN : Number(value));

function Swatch({ status }: { status: StatusKehadiran | 'NONE' }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-5 w-5 shrink-0 place-items-center rounded-shape-xs border ${SQUARE_STYLE[status]}`}
    >
      {status !== 'NONE' && <Icon name={STATUS_ICON[status]} size={14} />}
    </span>
  );
}

function StateBadge({ state }: { state: LimitState }) {
  const style = STATE_STYLE[state];
  return (
    <span className={`type-label-md inline-flex items-center gap-1.5 rounded-shape-sm px-2.5 py-1 ${style.className}`}>
      <Icon name={style.icon} size={16} filled />
      {STATE_LABEL[state]}
    </span>
  );
}

function MeetingSquare({
  pertemuanKe,
  status,
  onPaint,
}: {
  pertemuanKe: number;
  status: StatusKehadiran | undefined;
  onPaint: () => void;
}) {
  const label = meetingLabel(pertemuanKe, status);
  return (
    <button
      type="button"
      onClick={onPaint}
      aria-label={label}
      title={label}
      className={`state-layer flex h-10 w-10 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-shape-sm border ${SQUARE_STYLE[status ?? 'NONE']}`}
    >
      <span className={`font-code font-semibold leading-none ${status ? 'text-[0.6875rem]' : 'text-[0.8125rem]'}`}>
        {pertemuanKe}
      </span>
      {status && <Icon name={STATUS_ICON[status]} size={16} />}
    </button>
  );
}

export function AbsenceTracker() {
  const { isLoggedIn, ready } = useAuth();
  const [courses, setCourses] = useState<MataKuliah[] | null>(null);
  const [records, setRecords] = useState<Kehadiran[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [brush, setBrush] = useState<Brush>('HADIR');
  const [announcement, setAnnouncement] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ totalPertemuan: '', minKehadiran: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // What the server last confirmed per meeting, the per-meeting save queue and a
  // counter that lets a failed save skip its rollback when a newer paint superseded it.
  const confirmed = useRef(new Map<string, Kehadiran>());
  const queue = useRef(new Map<string, Promise<void>>());
  const latest = useRef(new Map<string, number>());

  useEffect(() => {
    if (!ready) return;
    confirmed.current = new Map();
    queue.current = new Map();
    latest.current = new Map();

    if (!isLoggedIn) {
      const sample = sampleAttendance(sampleCourses);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCourses(sample.courses);
      setRecords(sample.records);
      return;
    }

    let cancelled = false;
    Promise.all([api.getMataKuliah(), api.getKehadiran()])
      .then(([loadedCourses, loadedRecords]) => {
        if (cancelled) return;
        confirmed.current = new Map(loadedRecords.map((r) => [meetingKey(r.mataKuliahId, r.pertemuanKe), r]));
        setRecords(loadedRecords);
        setCourses(loadedCourses);
      })
      .catch(() => {
        if (cancelled) return;
        toast.error('Couldn’t load your attendance. Check your connection and try again.');
        setLoadError(true);
        setCourses([]);
      });
    return () => {
      cancelled = true;
    };
  }, [ready, isLoggedIn, attempt]);

  const summaries = useMemo(() => {
    const byCourse = new Map<string, Kehadiran[]>();
    for (const r of records) {
      const list = byCourse.get(r.mataKuliahId);
      if (list) list.push(r);
      else byCourse.set(r.mataKuliahId, [r]);
    }
    return new Map<string, AttendanceSummary>(
      (courses ?? []).map((c) => [c.id, summarizeAttendance(byCourse.get(c.id) ?? [], courseSettings(c))]),
    );
  }, [courses, records]);

  const retry = () => {
    setLoadError(false);
    setCourses(null);
    setAttempt((a) => a + 1);
  };

  /** Replaces one meeting's record in local state. null removes it. */
  const writeSquare = (courseId: string, pertemuanKe: number, next: Kehadiran | null) => {
    setRecords((prev) => {
      const rest = prev.filter((r) => !(r.mataKuliahId === courseId && r.pertemuanKe === pertemuanKe));
      return next ? [...rest, next] : rest;
    });
  };

  const paint = (course: MataKuliah, pertemuanKe: number) => {
    const current = summaries.get(course.id)?.byMeeting.get(pertemuanKe);
    if (brush === 'CLEAR' ? current === undefined : current === brush) return;

    const key = meetingKey(course.id, pertemuanKe);
    writeSquare(
      course.id,
      pertemuanKe,
      brush === 'CLEAR'
        ? null
        : { id: 'pending', pertemuanKe, status: brush, mataKuliahId: course.id, userId: '', createdAt: '', updatedAt: '' },
    );
    setAnnouncement(
      `Pertemuan ${pertemuanKe} of ${course.nama}: ${brush === 'CLEAR' ? 'cleared' : STATUS_LABEL[brush]}`,
    );

    // Sample records are edited locally so visitors can try the grid.
    if (!isLoggedIn) return;

    const seq = (latest.current.get(key) ?? 0) + 1;
    latest.current.set(key, seq);

    // Saves for one meeting run in order, so a delete always sees the id of the record before it.
    const save = async () => {
      try {
        if (brush === 'CLEAR') {
          const saved = confirmed.current.get(key);
          if (saved) await api.deleteKehadiran(saved.id);
          confirmed.current.delete(key);
        } else {
          const saved = await api.setKehadiran({ mataKuliahId: course.id, pertemuanKe, status: brush });
          confirmed.current.set(key, saved);
        }
      } catch {
        if (latest.current.get(key) === seq) writeSquare(course.id, pertemuanKe, confirmed.current.get(key) ?? null);
        toast.error(`Couldn’t save pertemuan ${pertemuanKe} of ${course.nama}. Try again.`);
      }
    };
    queue.current.set(key, (queue.current.get(key) ?? Promise.resolve()).then(save));
  };

  const openSettings = (course: MataKuliah) => {
    const s = courseSettings(course);
    setEditingId(course.id);
    setForm({ totalPertemuan: String(s.totalPertemuan), minKehadiran: String(s.minKehadiran) });
    setFormError('');
    setDialogOpen(true);
  };

  const handleSettingsSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validation = settingsSchema.safeParse({
      totalPertemuan: numberOrNaN(form.totalPertemuan),
      minKehadiran: numberOrNaN(form.minKehadiran),
    });
    if (!validation.success) {
      setFormError(validation.error.issues[0].message);
      return;
    }
    const values = validation.data;
    const id = editingId;
    if (!id) return;

    const apply = () =>
      setCourses((prev) => (prev ?? []).map((c) => (c.id === id ? { ...c, ...values } : c)));

    if (!isLoggedIn) {
      apply();
      setDialogOpen(false);
      return;
    }
    setSaving(true);
    try {
      await api.updateMataKuliah(id, values);
      apply();
      setDialogOpen(false);
      toast('Attendance rules saved');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Couldn’t save the rules. Try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!courses) return <LoadingIndicator label="Loading attendance" />;

  const editing = courses.find((c) => c.id === editingId);
  const formTotal = numberOrNaN(form.totalPertemuan);
  const formMin = numberOrNaN(form.minKehadiran);
  const formAllowed =
    Number.isInteger(formTotal) && formTotal >= 1 && formTotal <= MAX_PERTEMUAN && formMin >= 0 && formMin <= 100
      ? allowedAbsences(formTotal, formMin)
      : null;

  const states = countStates([...summaries.values()]);
  const num = 'font-code font-semibold text-on-surface';

  return (
    <div className="space-y-8">
      <PageHeader
        title="Absences"
        summary={
          courses.length === 0 ? (
            <p>Mark each pertemuan and see how many absences you have left.</p>
          ) : (
            <p>
              <span className={num}>{courses.length}</span> {courses.length === 1 ? 'course' : 'courses'}
              {states.limit === 0 && states.over === 0 ? (
                ' · all within their limits'
              ) : (
                <>
                  {' · '}
                  <span className={num}>{states.limit}</span> on the limit
                  {' · '}
                  <span className={num}>{states.over}</span> over the limit
                </>
              )}
            </p>
          )
        }
      />

      {!isLoggedIn && <SampleNotice what="absences. Marks you make here won’t be saved" />}

      {loadError ? (
        <div className="enter-2 flex flex-col items-center rounded-shape-xxl bg-surface-container-low px-6 py-16 text-center">
          <Icon name="cloud_off" size={40} className="text-on-surface-variant" />
          <h2 className="type-title-lg mt-4 text-on-surface">Couldn’t load your attendance</h2>
          <p className="type-body-md mt-1 max-w-sm text-on-surface-variant">
            Check your connection, then try again.
          </p>
          <button type="button" onClick={retry} className="btn btn-filled mt-6">
            <Icon name="refresh" />
            Try again
          </button>
        </div>
      ) : courses.length === 0 ? (
        <div className="enter-2 flex flex-col items-center rounded-shape-xxl bg-surface-container-low px-6 py-16 text-center">
          <Icon name="event_available" size={40} className="text-on-surface-variant" />
          <h2 className="type-title-lg mt-4 text-on-surface">No courses to track yet</h2>
          <p className="type-body-md mt-1 max-w-sm text-on-surface-variant">
            Add the mata kuliah you take this semester, then come back to mark each pertemuan.
          </p>
          <Link href="/course-management" className="btn btn-filled mt-6">
            <Icon name="school" />
            Go to courses
          </Link>
        </div>
      ) : (
        <div className="enter-2 space-y-4">
          <div className="sticky top-16 z-20 rounded-shape-xl border border-outline-variant bg-surface-container p-2 md:top-4">
            <div role="group" aria-label="Brush" className="flex flex-wrap items-center gap-2">
              <span className="type-label-lg px-2 text-on-surface-variant" aria-hidden="true">
                Brush
              </span>
              {STATUS_ORDER.map((status) => (
                <button
                  key={status}
                  type="button"
                  aria-pressed={brush === status}
                  onClick={() => setBrush(status)}
                  className="chip"
                >
                  <Swatch status={status} />
                  {STATUS_LABEL[status]}
                </button>
              ))}
              <button type="button" aria-pressed={brush === 'CLEAR'} onClick={() => setBrush('CLEAR')} className="chip">
                <Icon name="ink_eraser" size={18} />
                Clear
              </button>
            </div>
          </div>

          <ul aria-label="Legend" className="type-label-md flex flex-wrap gap-x-5 gap-y-2 px-2 text-on-surface-variant">
            {STATUS_ORDER.map((status) => (
              <li key={status} className="flex items-center gap-2">
                <Swatch status={status} />
                {STATUS_LABEL[status]}
              </li>
            ))}
            <li className="flex items-center gap-2">
              <Swatch status="NONE" />
              Not recorded
            </li>
          </ul>

          <ul className="space-y-3">
            {courses.map((course) => {
              const summary = summaries.get(course.id) ?? summarizeAttendance([], courseSettings(course));
              return (
                <li
                  key={course.id}
                  className="rounded-shape-xl bg-surface-container-low p-4 sm:p-5 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8"
                >
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="type-title-lg text-on-surface">{course.nama}</h2>
                      <button
                        type="button"
                        onClick={() => openSettings(course)}
                        aria-label={`Attendance rules for ${course.nama}`}
                        className="icon-btn -mr-2 -mt-1"
                      >
                        <Icon name="tune" />
                      </button>
                    </div>
                    <p className="type-body-md text-on-surface-variant">
                      <span className="font-code">{summary.totalPertemuan}</span> pertemuan · minimum{' '}
                      <span className="font-code">{summary.minKehadiran}%</span> attendance
                    </p>
                    <div className="mt-3">
                      <StateBadge state={summary.state} />
                    </div>
                    <p className="type-title-md mt-3 text-on-surface">{usedText(summary)}</p>
                    <p className="type-body-md text-on-surface-variant">{detailText(summary)}</p>
                  </div>

                  <div
                    role="group"
                    aria-label={`${course.nama}, pertemuan`}
                    className="mt-4 flex flex-wrap content-start gap-1.5 lg:mt-0"
                  >
                    {Array.from({ length: summary.totalPertemuan }, (_, i) => i + 1).map((n) => (
                      <MeetingSquare
                        key={n}
                        pertemuanKe={n}
                        status={summary.byMeeting.get(n)}
                        onPaint={() => paint(course, n)}
                      />
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <p role="status" className="sr-only">
        {announcement}
      </p>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Attendance rules"
        description={editing?.nama}
      >
        <form onSubmit={handleSettingsSubmit} noValidate className="space-y-5">
          <TextField
            id="absence-total"
            label="Pertemuan in the semester"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_PERTEMUAN}
            required
            autoFocus
            support="Between 1 and 32. Marks after the last pertemuan aren’t counted."
            value={form.totalPertemuan}
            onChange={(e) => setForm((p) => ({ ...p, totalPertemuan: e.target.value }))}
          />
          <TextField
            id="absence-min"
            label="Minimum attendance (%)"
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            required
            support={
              formAllowed === null
                ? 'Between 0 and 100'
                : `Allows up to ${formAllowed} ${formAllowed === 1 ? 'absence' : 'absences'}`
            }
            value={form.minKehadiran}
            onChange={(e) => setForm((p) => ({ ...p, minKehadiran: e.target.value }))}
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
            <button type="submit" disabled={saving} className="btn btn-filled">
              {saving ? 'Saving…' : 'Save rules'}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
