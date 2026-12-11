import type { Kehadiran, MataKuliah, StatusKehadiran } from '@/types';

export const DEFAULT_TOTAL_PERTEMUAN = 14;
export const DEFAULT_MIN_KEHADIRAN = 80;
export const MIN_PERTEMUAN = 1;
export const MAX_PERTEMUAN = 32;

export const STATUS_ORDER: StatusKehadiran[] = ['HADIR', 'IZIN', 'SAKIT', 'ALPA'];

/** Display names. Students say these words, so they stay Indonesian. */
export const STATUS_LABEL: Record<StatusKehadiran, string> = {
  HADIR: 'Hadir',
  IZIN: 'Izin',
  SAKIT: 'Sakit',
  ALPA: 'Alpa',
};

export interface AttendanceSettings {
  /** Meetings in the semester, a whole number from 1 to 32. */
  totalPertemuan: number;
  /** Minimum attendance in percent, 0–100. */
  minKehadiran: number;
}

/** Fills in defaults for courses from backends that don't send the settings yet. */
export function courseSettings(
  course: Pick<MataKuliah, 'totalPertemuan' | 'minKehadiran'>,
): AttendanceSettings {
  const total = Number.isFinite(course.totalPertemuan) ? Math.round(course.totalPertemuan as number) : DEFAULT_TOTAL_PERTEMUAN;
  const min = Number.isFinite(course.minKehadiran) ? (course.minKehadiran as number) : DEFAULT_MIN_KEHADIRAN;
  return {
    totalPertemuan: Math.min(MAX_PERTEMUAN, Math.max(MIN_PERTEMUAN, total)),
    minKehadiran: Math.min(100, Math.max(0, min)),
  };
}

/** floor(total × (100 − min) / 100): 14 meetings at 80% allow 2 absences. */
export function allowedAbsences(totalPertemuan: number, minKehadiran: number): number {
  // The epsilon absorbs float error when the minimum isn't a whole percent.
  return Math.floor((totalPertemuan * (100 - minKehadiran)) / 100 + 1e-9);
}

export type LimitState = 'safe' | 'limit' | 'over';

export type AttendanceRecord = Pick<Kehadiran, 'pertemuanKe' | 'status'>;

export interface AttendanceSummary extends AttendanceSettings {
  /** Status by meeting number, only for meetings 1…totalPertemuan that have a record. */
  byMeeting: Map<number, StatusKehadiran>;
  hadir: number;
  izin: number;
  sakit: number;
  alpa: number;
  recorded: number;
  unrecorded: number;
  /** IZIN + SAKIT + ALPA: every status other than HADIR is an absence. */
  absences: number;
  allowed: number;
  /** allowed − absences. Negative once over the limit. */
  remaining: number;
  state: LimitState;
}

/**
 * Summarises one course's records. Records for meetings above the course's
 * current totalPertemuan are ignored; if a meeting appears twice, the last wins.
 */
export function summarizeAttendance(
  records: readonly AttendanceRecord[],
  settings: AttendanceSettings,
): AttendanceSummary {
  const { totalPertemuan, minKehadiran } = settings;
  const byMeeting = new Map<number, StatusKehadiran>();
  for (const r of records) {
    if (Number.isInteger(r.pertemuanKe) && r.pertemuanKe >= 1 && r.pertemuanKe <= totalPertemuan) {
      byMeeting.set(r.pertemuanKe, r.status);
    }
  }

  const counts: Record<StatusKehadiran, number> = { HADIR: 0, IZIN: 0, SAKIT: 0, ALPA: 0 };
  for (const status of byMeeting.values()) counts[status] += 1;

  const absences = counts.IZIN + counts.SAKIT + counts.ALPA;
  const allowed = allowedAbsences(totalPertemuan, minKehadiran);
  const remaining = allowed - absences;

  return {
    totalPertemuan,
    minKehadiran,
    byMeeting,
    hadir: counts.HADIR,
    izin: counts.IZIN,
    sakit: counts.SAKIT,
    alpa: counts.ALPA,
    recorded: byMeeting.size,
    unrecorded: totalPertemuan - byMeeting.size,
    absences,
    allowed,
    remaining,
    state: remaining < 0 ? 'over' : remaining === 0 ? 'limit' : 'safe',
  };
}

export const STATE_LABEL: Record<LimitState, string> = {
  safe: 'Safe',
  limit: 'On the limit',
  over: 'Over the limit',
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "2 of 2 absences used" */
export function usedText(s: Pick<AttendanceSummary, 'absences' | 'allowed'>): string {
  return `${s.absences} of ${s.allowed} ${s.allowed === 1 ? 'absence' : 'absences'} used`;
}

/** The follow-up sentence that says what the count means in plain words. */
export function detailText(s: Pick<AttendanceSummary, 'state' | 'remaining' | 'minKehadiran' | 'allowed'>): string {
  const min = `${s.minKehadiran}%`;
  if (s.state === 'over') {
    return `${plural(-s.remaining, 'absence', 'absences')} over. You can no longer reach ${min}.`;
  }
  if (s.state === 'limit') {
    return s.allowed === 0
      ? `No absences allowed at ${min}. Miss one and you drop below it.`
      : `One more and you drop below ${min}.`;
  }
  return `${plural(s.remaining, 'absence', 'absences')} left before you drop below ${min}.`;
}

/** Combined sentence for screen readers and tooltips. */
export function describeSummary(s: AttendanceSummary): string {
  return `${usedText(s)}. ${detailText(s)}`;
}

/** Aria-label for one square, e.g. "Pertemuan 5, Sakit". */
export function meetingLabel(pertemuanKe: number, status: StatusKehadiran | undefined): string {
  return `Pertemuan ${pertemuanKe}, ${status ? STATUS_LABEL[status] : 'not recorded'}`;
}

/** Counts courses by state for the page summary. */
export function countStates(summaries: readonly Pick<AttendanceSummary, 'state'>[]): Record<LimitState, number> {
  const out: Record<LimitState, number> = { safe: 0, limit: 0, over: 0 };
  for (const s of summaries) out[s.state] += 1;
  return out;
}

/**
 * Sample attendance for visitors who aren't logged in. Each pattern has one
 * character per meeting: H hadir, I izin, S sakit, A alpa, "." not recorded.
 * Covers a safe, an on-the-limit and an over-the-limit course.
 */
const SAMPLE_PLANS: Record<string, AttendanceSettings & { pattern: string }> = {
  c1: { totalPertemuan: 16, minKehadiran: 75, pattern: 'HHSHHAHIH' },
  c2: { totalPertemuan: 14, minKehadiran: 80, pattern: 'HHAHSHHH' },
  c3: { totalPertemuan: 14, minKehadiran: 80, pattern: 'HAIHAHHH' },
  c4: { totalPertemuan: 12, minKehadiran: 75, pattern: 'HHHHIHHH' },
};

const PATTERN_STATUS: Record<string, StatusKehadiran> = { H: 'HADIR', I: 'IZIN', S: 'SAKIT', A: 'ALPA' };

export function sampleAttendance(courses: readonly MataKuliah[]): { courses: MataKuliah[]; records: Kehadiran[] } {
  const records: Kehadiran[] = [];
  const withSettings = courses.map((course) => {
    const plan = SAMPLE_PLANS[course.id];
    if (!plan) return course;
    [...plan.pattern].forEach((ch, i) => {
      const status = PATTERN_STATUS[ch];
      if (!status) return;
      records.push({
        id: `sample-${course.id}-${i + 1}`,
        pertemuanKe: i + 1,
        status,
        mataKuliahId: course.id,
        userId: '',
        createdAt: '',
        updatedAt: '',
      });
    });
    return { ...course, totalPertemuan: plan.totalPertemuan, minKehadiran: plan.minKehadiran };
  });
  return { courses: withSettings, records };
}
