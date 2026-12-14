import type { Tugas } from '@/types';

/**
 * Urgency tiers, from calm to critical. Each tier has its own shape
 * (see components/ui/deadline-shape.tsx) and container color.
 */
export type Urgency = 'later' | 'week' | 'soon' | 'today' | 'late' | 'done';

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/**
 * Turns a date picker value (YYYY-MM-DD) into the end of that day in the student's own
 * time zone. Sending the bare date would store midnight UTC, which shows as the day before
 * anywhere west of UTC.
 */
export function endOfLocalDay(date: string): string {
  return new Date(`${date}T23:59:59`).toISOString();
}

/** Whole calendar days from today until the deadline. Negative when late. */
export function daysUntil(deadline: string, now = new Date()): number {
  return Math.round((startOfDay(new Date(deadline)) - startOfDay(now)) / DAY);
}

export function urgencyOf(days: number, done = false): Urgency {
  if (done) return 'done';
  if (days < 0) return 'late';
  if (days === 0) return 'today';
  if (days <= 2) return 'soon';
  if (days <= 7) return 'week';
  return 'later';
}

/**
 * The countdown Indonesian students already use: H-3 is three days before
 * the deadline, "Hari H" is the day itself, H+1 is one day late.
 */
export function countdownLabel(days: number): string {
  if (days === 0) return 'Hari H';
  return days > 0 ? `H-${days}` : `H+${-days}`;
}

export function describeDeadline(days: number, done = false): string {
  if (done) return 'Done';
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  if (days === -1) return '1 day late';
  if (days < 0) return `${-days} days late`;
  return `${days} days left`;
}

export function formatDate(deadline: string) {
  return new Date(deadline).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

/** Deadline-ordered, with finished tasks last. */
export function byDeadline(a: Tugas, b: Tugas) {
  const doneA = a.status === 'COMPLETED' ? 1 : 0;
  const doneB = b.status === 'COMPLETED' ? 1 : 0;
  if (doneA !== doneB) return doneA - doneB;
  return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
}

export const STATUS_ORDER = ['PENDING', 'IN_PROGRESS', 'COMPLETED'] as const;
export type Status = (typeof STATUS_ORDER)[number];

/**
 * Older rows can carry the database's former default ("Not Started") or a display label.
 * Anything unrecognised counts as not started, so every task lands in a lane.
 */
export function normalizeStatus(status: unknown): Status {
  const key = typeof status === 'string' ? status.trim().toUpperCase().replace(/\s+/g, '_') : '';
  if (key === 'IN_PROGRESS') return 'IN_PROGRESS';
  if (key === 'COMPLETED' || key === 'DONE') return 'COMPLETED';
  return 'PENDING';
}

export const STATUS_META: Record<Status, { label: string; icon: string }> = {
  PENDING: { label: 'Not started', icon: 'radio_button_unchecked' },
  IN_PROGRESS: { label: 'In progress', icon: 'progress_activity' },
  COMPLETED: { label: 'Done', icon: 'check_circle' },
};
