'use client';

import { useEffect, useState, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Dialog } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { LoadingIndicator } from '@/components/ui/loading-indicator';
import { PageHeader } from '@/components/ui/page-header';
import { SampleNotice } from '@/components/ui/sample-notice';
import { TextArea, TextField } from '@/components/ui/text-field';
import { api } from '@/lib/api';
import { sampleCourses } from '@/lib/sample-data';
import { useAuth } from '@/lib/use-auth';
import type { MataKuliah } from '@/types';

const MAX_SKS = 6;

const courseSchema = z.object({
  nama: z.string().trim().min(3, 'Course name needs at least 3 characters.').max(100, 'Keep the course name under 100 characters.'),
  deskripsi: z.string().max(500, 'Keep the description under 500 characters.').optional(),
  sks: z.number().int().min(1, 'SKS must be between 1 and 6.').max(MAX_SKS, 'SKS must be between 1 and 6.'),
});

const emptyForm = { nama: '', deskripsi: '', sks: 3 };

/** One segment per credit, out of the usual 6-SKS maximum. */
function SksMeter({ sks }: { sks: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: MAX_SKS }, (_, i) => (
          <span
            key={i}
            className={`h-2 w-4 rounded-full ${i < sks ? 'bg-primary' : 'bg-surface-container-highest'}`}
          />
        ))}
      </div>
      <span className="font-code text-sm font-semibold text-on-surface">{sks} SKS</span>
    </div>
  );
}

export function CourseManagement() {
  const { isLoggedIn, ready } = useAuth();
  const [courses, setCourses] = useState<MataKuliah[] | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (isLoggedIn) {
      api
        .getMataKuliah()
        .then(setCourses)
        .catch(() => {
          toast.error('Couldn’t load your courses. Check your connection and refresh.');
          setCourses([]);
        });
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCourses(sampleCourses);
    }
  }, [ready, isLoggedIn]);

  const openDialog = () => {
    setFormError('');
    setDialogOpen(true);
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validation = courseSchema.safeParse(formData);
    if (!validation.success) {
      setFormError(validation.error.issues[0].message);
      return;
    }
    setSubmitting(true);
    try {
      const created: MataKuliah = await api.createMataKuliah(validation.data);
      setCourses((prev) => [...(prev ?? []), created]);
      setFormData(emptyForm);
      setDialogOpen(false);
      toast(`Added ${created.nama}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Couldn’t add the course. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!courses) return <LoadingIndicator label="Loading courses" />;

  const totalSks = courses.reduce((sum, c) => sum + c.sks, 0);
  const totalTasks = courses.reduce((sum, c) => sum + (c._count?.tugas ?? 0), 0);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Courses"
        summary={
          courses.length > 0 ? (
            <p>
              <span className="font-code font-semibold text-on-surface">{courses.length}</span> courses ·{' '}
              <span className="font-code font-semibold text-on-surface">{totalSks}</span> SKS ·{' '}
              <span className="font-code font-semibold text-on-surface">{totalTasks}</span> tasks this semester
            </p>
          ) : (
            <p>The mata kuliah you take this semester.</p>
          )
        }
        action={
          isLoggedIn && (
            <button type="button" onClick={openDialog} className="btn btn-filled btn-lg hidden md:inline-flex">
              <Icon name="add" />
              New course
            </button>
          )
        }
      />

      {!isLoggedIn && <SampleNotice what="courses" />}

      {courses.length === 0 ? (
        <div className="enter-2 flex flex-col items-center rounded-shape-xxl bg-surface-container-low px-6 py-16 text-center">
          <Icon name="school" size={40} className="text-on-surface-variant" />
          <h2 className="type-title-lg mt-4 text-on-surface">No courses yet</h2>
          <p className="type-body-md mt-1 max-w-sm text-on-surface-variant">
            Add the courses you take this semester. Tasks are filed under a course.
          </p>
          <button type="button" onClick={openDialog} className="btn btn-filled mt-6">
            <Icon name="add" />
            Add your first course
          </button>
        </div>
      ) : (
        <ul className="enter-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <li key={course.id} className="flex flex-col rounded-shape-xl bg-surface-container-low p-6">
              <SksMeter sks={course.sks} />
              <h2 className="type-title-lg mt-5 text-on-surface">{course.nama}</h2>
              {course.deskripsi && (
                <p className="type-body-md mt-2 line-clamp-3 text-on-surface-variant">{course.deskripsi}</p>
              )}
              <p className="type-label-lg mt-auto flex items-center gap-2 pt-6 text-on-surface-variant">
                <Icon name="checklist" size={18} />
                {course._count?.tugas ?? 0} {(course._count?.tugas ?? 0) === 1 ? 'task' : 'tasks'}
              </p>
            </li>
          ))}
        </ul>
      )}

      {isLoggedIn && (
        <button type="button" onClick={openDialog} className="fab fixed bottom-24 right-4 z-20 md:hidden">
          <Icon name="add" />
          New course
        </button>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="New course">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <TextField
            id="course-name"
            label="Course name"
            required
            autoFocus
            value={formData.nama}
            onChange={(e) => setFormData((p) => ({ ...p, nama: e.target.value }))}
          />
          <TextField
            id="course-sks"
            label="Credits (SKS)"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_SKS}
            required
            support="Between 1 and 6"
            value={formData.sks}
            onChange={(e) => setFormData((p) => ({ ...p, sks: Number(e.target.value) }))}
          />
          <TextArea
            id="course-description"
            label="Description (optional)"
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
              {submitting ? 'Adding…' : 'Add course'}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
