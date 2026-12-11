import type { MataKuliah, Tugas } from '@/types';

/**
 * Sample data shown to visitors who are not logged in. Deadlines are
 * relative to today so every urgency tier is always on screen.
 */
function inDays(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T12:00:00`;
}

const base = { deskripsi: '', userId: '', createdAt: '', updatedAt: '' };

const algo = { id: 'c1', nama: 'Design & Analysis of Algorithms', sks: 4 };
const stats = { id: 'c2', nama: 'Probability & Statistics', sks: 3 };
const history = { id: 'c3', nama: 'Modern Indonesian History', sks: 2 };
const hci = { id: 'c4', nama: 'Human-Computer Interaction', sks: 3 };

export const sampleCourses: MataKuliah[] = [
  { ...base, ...algo, deskripsi: 'Divide and conquer, greedy methods, dynamic programming and NP-completeness.', _count: { tugas: 3 } },
  { ...base, ...stats, deskripsi: 'Random variables, distributions, estimation and hypothesis testing.', _count: { tugas: 2 } },
  { ...base, ...history, deskripsi: 'Indonesia from the national awakening to Reformasi.', _count: { tugas: 1 } },
  { ...base, ...hci, deskripsi: 'User research, prototyping and usability evaluation.', _count: { tugas: 2 } },
];

export function sampleTasks(): Tugas[] {
  return [
    { ...base, id: 't1', nama: 'Problem set 5: dynamic programming', status: 'IN_PROGRESS', deadline: inDays(0), mataKuliahId: algo.id, mataKuliah: algo },
    { ...base, id: 't2', nama: 'Usability test report', status: 'PENDING', deadline: inDays(1), mataKuliahId: hci.id, mataKuliah: hci },
    { ...base, id: 't3', nama: 'Hypothesis testing worksheet', status: 'PENDING', deadline: inDays(4), mataKuliahId: stats.id, mataKuliah: stats },
    { ...base, id: 't4', nama: 'Reading reflection: Sumpah Pemuda', status: 'PENDING', deadline: inDays(12), mataKuliahId: history.id, mataKuliah: history },
    { ...base, id: 't5', nama: 'Quiz 3 corrections', status: 'IN_PROGRESS', deadline: inDays(-2), mataKuliahId: stats.id, mataKuliah: stats },
    { ...base, id: 't6', nama: 'Lo-fi prototype', status: 'COMPLETED', deadline: inDays(-5), mataKuliahId: hci.id, mataKuliah: hci },
    { ...base, id: 't7', nama: 'Greedy algorithms quiz', status: 'COMPLETED', deadline: inDays(-8), mataKuliahId: algo.id, mataKuliah: algo },
    { ...base, id: 't8', nama: 'Group presentation slides', status: 'PENDING', deadline: inDays(6), mataKuliahId: algo.id, mataKuliah: algo },
  ];
}
