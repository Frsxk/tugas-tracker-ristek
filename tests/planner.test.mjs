// Node runs the TypeScript modules directly (type stripping), so these tests need no build step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeForScore, projectSemester, summarizeGrades, targetAverage, gradeScale } from '../lib/grades.ts';
import { allowedAbsences, summarizeAttendance } from '../lib/attendance.ts';
import { countdownLabel, daysUntil, endOfLocalDay, normalizeStatus } from '../lib/deadline.ts';

test('grade boundaries follow the UI scale', () => {
  assert.deepEqual([85, 84.99, 80, 55, 39.99].map((score) => gradeForScore(score).letter), ['A', 'A−', 'A−', 'C', 'E']);
});

test('ungraded components give a range and a target average', () => {
  const summary = summarizeGrades([{ bobot: 60, nilai: 80 }, { bobot: 40, nilai: null }]);
  assert.deepEqual([summary.worst.score, summary.best.score], [48, 88]);
  assert.deepEqual(targetAverage(summary, gradeScale[0]), { status: 'needed', average: 92.5 });
});

test('semester IP only counts complete courses, weighted by SKS', () => {
  const result = projectSemester(
    [{ id: 'a', sks: 3 }, { id: 'b', sks: 2 }, { id: 'c', sks: 4 }],
    [
      { mataKuliahId: 'a', bobot: 100, nilai: 90 },
      { mataKuliahId: 'b', bobot: 100, nilai: 72 },
      { mataKuliahId: 'c', bobot: 100, nilai: null },
    ],
  );
  assert.equal(result.ip, (4 * 3 + 3 * 2) / 5);
  assert.deepEqual([result.completedSks, result.incompleteCourses], [5, 1]);
});

test('every non-HADIR mark counts toward the absence limit', () => {
  assert.equal(allowedAbsences(14, 80), 2);
  const settings = { totalPertemuan: 14, minKehadiran: 80 };
  const marks = (statuses) => statuses.map((status, i) => ({ pertemuanKe: i + 1, status }));
  assert.equal(summarizeAttendance(marks(['IZIN']), settings).state, 'safe');
  assert.equal(summarizeAttendance(marks(['IZIN', 'SAKIT']), settings).state, 'limit');
  assert.equal(summarizeAttendance(marks(['IZIN', 'SAKIT', 'ALPA']), settings).state, 'over');
  // Marks beyond the course's meeting count are ignored.
  assert.equal(summarizeAttendance([{ pertemuanKe: 15, status: 'ALPA' }], settings).absences, 0);
});

test('countdowns use H-n, Hari H and H+n', () => {
  assert.deepEqual([3, 0, -2].map(countdownLabel), ['H-3', 'Hari H', 'H+2']);
});

test('a picked due date stays on that calendar day', () => {
  const stored = endOfLocalDay('2026-12-20');
  const local = new Date(stored);
  assert.deepEqual([local.getFullYear(), local.getMonth(), local.getDate()], [2026, 11, 20]);
  assert.equal(daysUntil(stored, new Date(2026, 11, 20, 8)), 0);
});

test('unknown task statuses fall back to not started', () => {
  assert.deepEqual(
    ['Not Started', 'In Progress', 'Completed', 'IN_PROGRESS', null, 'archived'].map(normalizeStatus),
    ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'IN_PROGRESS', 'PENDING', 'PENDING'],
  );
});
