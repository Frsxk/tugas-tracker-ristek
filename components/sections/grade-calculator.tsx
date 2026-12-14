'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Dialog } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { LoadingIndicator } from '@/components/ui/loading-indicator';
import { PageHeader } from '@/components/ui/page-header';
import { SampleNotice } from '@/components/ui/sample-notice';
import { SelectField, TextField } from '@/components/ui/text-field';
import { api } from '@/lib/api';
import {
  gradePresets,
  gradeScale,
  projectSemester,
  sampleGradeComponents,
  summarizeGrades,
  targetAverage,
  type Grade,
} from '@/lib/grades';
import { sampleCourses } from '@/lib/sample-data';
import { useAuth } from '@/lib/use-auth';
import type { KomponenNilai, MataKuliah } from '@/types';

type ComponentValues = Pick<KomponenNilai, 'nama' | 'bobot' | 'nilai'>;
type ComponentField = keyof ComponentValues;
type ComponentPatch = Partial<ComponentValues>;
type PendingChange =
  | { kind: 'create'; component: KomponenNilai }
  | { kind: 'edit'; id: string; patch: ComponentPatch }
  | { kind: 'delete'; id: string };

function percentField(message: string) {
  return z.string().trim()
    .regex(/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/, message)
    .transform((value) => Number(value.replace(',', '.')))
    .pipe(z.number({ error: message }).min(0, message).max(100, message));
}

const componentSchema = z.object({
  nama: z.string().trim().min(1, 'Enter a component name.').max(60, 'Keep the name to 60 characters.'),
  // A component with no weight can't affect the grade, and the API rejects it.
  bobot: percentField('Enter a weight above 0, up to 100.').refine((weight) => weight > 0, 'Enter a weight above 0, up to 100.'),
  nilai: z.string().trim().pipe(
    z.union(
      [z.literal('').transform(() => null), percentField('Enter a score from 0 to 100.')],
      { error: 'Enter a score from 0 to 100.' },
    ),
  ),
});
const fieldLabels = { nama: 'Component name', bobot: 'Weight (%)', nilai: 'Score' };
const emptyForm = { nama: '', bobot: '', nilai: '' };
const fieldErrors = '[&_.field-input[aria-invalid=true]]:border-error [&_.field-support]:text-error';
const formatWeight = new Intl.NumberFormat('en', { maximumFractionDigits: 12 }).format;
const formatScore = new Intl.NumberFormat('en', { maximumFractionDigits: 2, roundingMode: 'floor' }).format;
const formatTarget = new Intl.NumberFormat('en', { maximumFractionDigits: 2, roundingMode: 'ceil' }).format;

function InlineGradeField({
  component,
  field,
  readOnly,
  onSave,
}: {
  component: KomponenNilai;
  field: ComponentField;
  readOnly: boolean;
  onSave: (patch: ComponentPatch) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState('');
  const value = component[field];
  const label = fieldLabels[field];

  function commit() {
    if (draft === null) return;
    const result = componentSchema.shape[field].safeParse(draft);
    if (!result.success) {
      setError(result.error.issues[0].message);
      return;
    }
    setDraft(null);
    setError('');
    if (result.data !== value) onSave({ [field]: result.data });
  }

  return (
    <TextField
      id={id}
      label={label}
      aria-label={field === 'nama' ? undefined : `${label} for ${component.nama}`}
      aria-invalid={error ? true : undefined}
      className={`min-w-0 ${fieldErrors} ${field === 'nama' ? 'col-span-full sm:col-span-1' : '[&_.field-input]:font-code'}`}
      inputMode={field === 'nama' ? undefined : 'decimal'}
      readOnly={readOnly}
      support={error || undefined}
      value={draft ?? value ?? ''}
      onChange={(event) => {
        setDraft(event.target.value);
        setError('');
      }}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          commit();
        }
        if (event.key === 'Escape') {
          setDraft(null);
          setError('');
        }
      }}
    />
  );
}

function GradeComponents({
  components,
  creatingIds,
  onAdd,
  onSave,
  onDelete,
}: {
  components: KomponenNilai[];
  creatingIds: ReadonlySet<string>;
  onAdd: (components: readonly ComponentValues[]) => void;
  onSave: (component: KomponenNilai, patch: ComponentPatch) => void;
  onDelete: (component: KomponenNilai) => void;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<ComponentField, string[]>>>({});

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = componentSchema.safeParse(form);
    if (!result.success) {
      setErrors(z.flattenError(result.error).fieldErrors);
      return;
    }
    onAdd([result.data]);
    setDialogOpen(false);
  }

  return (
    <section aria-labelledby="grade-components">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="grade-components" className="type-title-lg">Components</h2>
        <button
          type="button"
          className="btn btn-tonal"
          onClick={() => {
            setForm(emptyForm);
            setErrors({});
            setDialogOpen(true);
          }}
        >
          <Icon name="add" />
          Add component
        </button>
      </div>
      {components.length === 0 ? (
        <div className="space-y-3 rounded-shape-xl bg-surface-container-low p-4 sm:p-5">
          <p className="type-body-md text-on-surface-variant">
            Start with a preset or add your own components from the course syllabus.
          </p>
          <div role="group" aria-label="Component presets" className="flex flex-wrap gap-2">
            {gradePresets.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => onAdd(preset.components.map((part) => ({ ...part, nilai: null })))}
                className="btn btn-outlined h-auto min-h-11 flex-col items-start gap-0 rounded-shape-md px-3 py-2 text-left whitespace-normal"
              >
                {preset.name}
                <span className="type-label-md font-code">
                  {preset.components.map(({ nama, bobot }) => `${nama} ${bobot}%`).join(' · ')}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <p className="type-body-md mb-3 text-on-surface-variant">
            Leave ungraded scores blank. Changes save when you press Enter or leave a field.
          </p>
          <ul className="space-y-2">
            {components.map((component) => {
              const creating = creatingIds.has(component.id);
              return (
                <li
                  key={component.id}
                  className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.5rem] items-start gap-3 rounded-shape-lg bg-surface-container-low p-3 pt-4 [--field-bg:var(--md-surface-container-low)] sm:grid-cols-[minmax(0,1fr)_minmax(6rem,8rem)_minmax(6rem,8rem)_2.5rem] sm:px-4"
                >
                  {(['nama', 'bobot', 'nilai'] as const).map((field) => (
                    <InlineGradeField
                      key={field}
                      component={component}
                      field={field}
                      readOnly={creating}
                      onSave={(patch) => onSave(component, patch)}
                    />
                  ))}
                  <button
                    type="button"
                    aria-label={`Delete ${component.nama}`}
                    disabled={creating}
                    onClick={() => onDelete(component)}
                    className="icon-btn mt-2"
                  >
                    <Icon name="delete" />
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="New component">
        <form onSubmit={submit} noValidate className="space-y-5">
          {(['nama', 'bobot', 'nilai'] as const).map((field) => (
            <TextField
              key={field}
              id={`new-grade-${field}`}
              label={fieldLabels[field]}
              required={field !== 'nilai'}
              autoFocus={field === 'nama'}
              inputMode={field === 'nama' ? undefined : 'decimal'}
              className={errors[field] ? fieldErrors : undefined}
              aria-invalid={errors[field] ? true : undefined}
              support={errors[field]?.[0] ?? (field === 'nilai' ? 'Leave blank if ungraded.' : undefined)}
              value={form[field]}
              onChange={(event) => {
                setForm((previous) => ({ ...previous, [field]: event.target.value }));
                setErrors((previous) => ({ ...previous, [field]: undefined }));
              }}
            />
          ))}
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDialogOpen(false)} className="btn btn-text">Cancel</button>
            <button type="submit" className="btn btn-filled">Add component</button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}

function CourseResult({ summary }: { summary: ReturnType<typeof summarizeGrades> }) {
  const { totalWeight, gradedWeight, earnedPoints, worst, best, isComplete } = summary;
  return (
    <>
      <section aria-labelledby="grade-result" className="rounded-shape-xl bg-primary-container p-5 text-on-primary-container sm:p-7">
        <div aria-live="polite">
          <h2 id="grade-result" className="type-title-md">{isComplete ? 'Final grade' : 'Possible final grade'}</h2>
          <p className="type-display-lg mt-2">
            {worst.grade.letter === best.grade.letter ? worst.grade.letter : `${worst.grade.letter} to ${best.grade.letter}`}
          </p>
          <p className="type-body-lg mt-2">
            <span className="font-code">
              {worst.score === best.score ? formatScore(worst.score) : `${formatScore(worst.score)}–${formatScore(best.score)}`}
            </span>{' '}
            points
          </p>
        </div>
        <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-3 border-t border-current/20 pt-4">
          <div>
            <dt className="type-label-md">Total weight</dt>
            <dd className="font-code">{formatWeight(totalWeight)}%</dd>
          </div>
          <div>
            <dt className="type-label-md">Graded weight</dt>
            <dd className="font-code">{formatWeight(gradedWeight)}%</dd>
          </div>
          <div>
            <dt className="type-label-md">Earned points</dt>
            <dd className="font-code">{formatScore(earnedPoints)}</dd>
          </div>
        </dl>
      </section>
      {totalWeight !== 100 && (
        <p role="status" className="type-body-md flex items-start gap-3 rounded-shape-lg bg-error-container p-4 text-on-error-container">
          <Icon name="warning" size={20} />
          <span>
            Weights total <span className="font-code">{formatWeight(totalWeight)}%</span>. Grades use the weights as entered, and any missing weight counts as zero.
          </span>
        </p>
      )}
    </>
  );
}

function CourseTarget({ summary }: { summary: ReturnType<typeof summarizeGrades> }) {
  const [target, setTarget] = useState<Grade>(gradeScale[0]);
  const result = targetAverage(summary, target);
  return (
    <section aria-labelledby="grade-target" className="rounded-shape-xl bg-surface-container-low p-5">
      <h2 id="grade-target" className="type-title-lg">Target grade</h2>
      <div role="group" aria-labelledby="grade-target" className="mt-3 flex flex-wrap gap-2">
        {gradeScale.map((grade) => (
          <button
            key={grade.letter}
            type="button"
            aria-pressed={target === grade}
            onClick={() => setTarget(grade)}
            className="chip"
          >
            {target === grade && <Icon name="check" />}
            {grade.letter}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="type-body-md mt-4 text-on-surface-variant">
        {result.status === 'secured' && <>You’ve already secured {target.letter} or higher.</>}
        {result.status === 'unreachable' && <>{target.letter} is out of reach with the scores and weights entered.</>}
        {result.status === 'needed' && (
          <>Average at least <strong className="font-code text-on-surface">{formatTarget(result.average)}</strong> on the ungraded components to reach {target.letter}.</>
        )}
      </p>
    </section>
  );
}

function GradeWorkspace({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [courses, setCourses] = useState<MataKuliah[]>(isLoggedIn ? [] : sampleCourses);
  const [components, setComponents] = useState<KomponenNilai[]>(isLoggedIn ? [] : sampleGradeComponents);
  const [pending, setPending] = useState<PendingChange[]>([]);
  const [loadStatus, setLoadStatus] = useState(isLoggedIn ? 'loading' : 'ready');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState<string>();
  const saveQueues = useRef(new Map<string, Promise<void>>());
  const nextId = useRef(0);

  useEffect(() => {
    if (!isLoggedIn) return;
    let ignore = false;
    Promise.all([api.getMataKuliah(), api.getKomponenNilai()])
      .then(([loadedCourses, loadedComponents]) => {
        if (ignore) return;
        setCourses(loadedCourses);
        setComponents(loadedComponents);
        setLoadStatus('ready');
      })
      .catch(() => {
        if (ignore) return;
        setLoadStatus('error');
        toast.error('Couldn’t load your grades. Check your connection and try again.');
      });
    return () => { ignore = true; };
  }, [isLoggedIn, loadAttempt]);

  const course = courses.find(({ id }) => id === selectedId) ?? courses[0];
  const visibleById = new Map(components.map((component) => [component.id, component]));
  const creatingIds = new Set<string>();
  for (const change of pending) {
    if (change.kind === 'create') {
      visibleById.set(change.component.id, change.component);
      creatingIds.add(change.component.id);
    } else if (change.kind === 'delete') {
      visibleById.delete(change.id);
    } else {
      const component = visibleById.get(change.id);
      if (component) visibleById.set(change.id, { ...component, ...change.patch });
    }
  }
  const visible = [...visibleById.values()];
  const courseComponents = visible.filter((component) => component.mataKuliahId === course?.id);
  const summary = summarizeGrades(courseComponents);
  const semester = projectSemester(courses, visible);

  function saveComponent(component: KomponenNilai, patch: ComponentPatch) {
    const { id } = component;
    if (!isLoggedIn) {
      setComponents((previous) => previous.map((part) => part.id === id ? { ...part, ...patch } : part));
      return;
    }

    const change = { kind: 'edit', id, patch } as const;
    setPending((previous) => [...previous, change]);
    // Serialize writes for this row while other scores remain editable.
    const task = (saveQueues.current.get(id) ?? Promise.resolve()).then(async () => {
      try {
        const saved = await api.updateKomponenNilai(id, patch);
        setComponents((previous) => previous.map((part) => part.id === id ? saved : part));
      } catch {
        toast.error(`Couldn’t save changes to “${component.nama}”. Try again.`);
      } finally {
        setPending((previous) => previous.filter((item) => item !== change));
      }
    });
    saveQueues.current.set(id, task);
    void task.then(() => {
      if (saveQueues.current.get(id) === task) saveQueues.current.delete(id);
    });
  }

  async function deleteComponent({ id, nama }: KomponenNilai) {
    const change = { kind: 'delete', id } as const;
    if (isLoggedIn) setPending((previous) => [...previous, change]);
    try {
      if (isLoggedIn) {
        await saveQueues.current.get(id);
        await api.deleteKomponenNilai(id);
      }
      setComponents((previous) => previous.filter((part) => part.id !== id));
      toast(`Deleted “${nama}”.`);
    } catch {
      toast.error(`Couldn’t delete “${nama}”. Try again.`);
    } finally {
      if (isLoggedIn) setPending((previous) => previous.filter((item) => item !== change));
    }
  }

  async function addComponents(mataKuliahId: string, values: readonly ComponentValues[]) {
    const inputs = values.map((value) => ({ ...value, mataKuliahId }));
    const changes = inputs.map((input) => ({
      kind: 'create' as const,
      component: { ...input, id: `local-grade-${++nextId.current}`, userId: '', createdAt: '', updatedAt: '' },
    }));
    if (!isLoggedIn) {
      setComponents((previous) => [...previous, ...changes.map(({ component }) => component)]);
      return;
    }

    setPending((previous) => [...previous, ...changes]);
    const results = await Promise.allSettled(inputs.map((input) => api.createKomponenNilai(input)));
    const saved: KomponenNilai[] = [];
    const failed: string[] = [];
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') saved.push(result.value);
      else failed.push(inputs[index].nama);
    });
    setComponents((previous) => [...previous, ...saved]);
    setPending((previous) => previous.filter((change) => change.kind !== 'create' || !changes.includes(change)));
    if (failed.length) {
      const action = saved.length ? 'Add the missing components individually.' : 'Try again.';
      toast.error(`Couldn’t add ${failed.join(', ')}. ${action}`);
    }
  }

  if (loadStatus === 'loading') return <LoadingIndicator label="Loading your grades" />;

  return (
    <div className="space-y-6">
      <PageHeader title="Grades" summary={<p>Calculate course grades and see your semester IP.</p>} />
      {!isLoggedIn && <SampleNotice what="grades. Changes here are temporary" />}

      {loadStatus === 'error' ? (
        <section className="enter-2 rounded-shape-xl bg-surface-container-low p-6">
          <h2 className="type-title-lg">Grades couldn’t load</h2>
          <p className="type-body-md mt-1 text-on-surface-variant">Check your connection and try again.</p>
          <button
            type="button"
            className="btn btn-tonal mt-4"
            onClick={() => {
              setLoadStatus('loading');
              setLoadAttempt((previous) => previous + 1);
            }}
          >
            Try again
          </button>
        </section>
      ) : !course ? (
        <section className="enter-2 flex flex-col items-center rounded-shape-xxl bg-surface-container-low px-6 py-16 text-center">
          <Icon name="school" size={40} className="text-on-surface-variant" />
          <h2 className="type-title-lg mt-4">No courses yet</h2>
          <p className="type-body-md mt-1 text-on-surface-variant">Add a course to start calculating grades.</p>
          <Link href="/course-management" className="btn btn-filled mt-6">Go to courses</Link>
        </section>
      ) : (
        <div className="enter-2 space-y-5">
          <SelectField
            id="grade-course"
            label="Course"
            className="max-w-lg"
            value={course.id}
            onChange={(event) => setSelectedId(event.target.value)}
          >
            {courses.map(({ id, nama, sks }) => <option key={id} value={id}>{nama} · {sks} SKS</option>)}
          </SelectField>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-4">
              {courseComponents.length > 0 && <CourseResult summary={summary} />}
              <GradeComponents
                key={course.id}
                components={courseComponents}
                creatingIds={creatingIds}
                onAdd={(values) => addComponents(course.id, values)}
                onSave={saveComponent}
                onDelete={deleteComponent}
              />
            </div>
            <aside aria-label="Grade projections" className="min-w-0 space-y-4">
              {courseComponents.length > 0 && <CourseTarget summary={summary} />}
              <section aria-labelledby="semester-ip" className="rounded-shape-xl bg-surface-container-low p-5">
                <h2 id="semester-ip" className="type-title-lg">Semester IP</h2>
                <div aria-live="polite" className="mt-2">
                  {semester.ip === null ? (
                    <p className="type-body-md text-on-surface-variant">Enter all scores for a course to see your IP.</p>
                  ) : (
                    <>
                      <p className="type-headline-lg font-code">{semester.ip.toFixed(2)}</p>
                      <p className="type-body-md text-on-surface-variant">
                        Weighted by <span className="font-code">{semester.completedSks}</span> SKS from completed courses.
                      </p>
                    </>
                  )}
                  <p className="type-body-md mt-2 text-on-surface-variant">
                    <span className="font-code">{semester.incompleteCourses}</span>{' '}
                    {semester.incompleteCourses === 1 ? 'course is' : 'courses are'} still incomplete.
                  </p>
                </div>
              </section>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}

export function GradeCalculator() {
  const { isLoggedIn, ready, user } = useAuth();
  if (!ready) return <LoadingIndicator label="Loading your grades" />;
  return <GradeWorkspace key={user?.id ?? 'sample'} isLoggedIn={isLoggedIn} />;
}
