import type { KomponenNilai, MataKuliah } from '@/types';

const failingGrade = { letter: 'E', minimum: 0, points: 0 } as const;

export const gradeScale = [
  { letter: 'A', minimum: 85, points: 4.0 },
  { letter: 'A−', minimum: 80, points: 3.7 },
  { letter: 'B+', minimum: 75, points: 3.3 },
  { letter: 'B', minimum: 70, points: 3.0 },
  { letter: 'B−', minimum: 65, points: 2.7 },
  { letter: 'C+', minimum: 60, points: 2.3 },
  { letter: 'C', minimum: 55, points: 2.0 },
  { letter: 'D', minimum: 40, points: 1.0 },
  failingGrade,
] as const;

export type Grade = (typeof gradeScale)[number];

export function gradeForScore(score: number): Grade {
  return gradeScale.find(({ minimum }) => score >= minimum) ?? failingGrade;
}

type WeightedScore = Pick<KomponenNilai, 'bobot' | 'nilai'>;

// Remove floating-point noise from weighted sums before comparing them with grade cutoffs.
function cleanDecimal(value: number) {
  return Number(value.toFixed(12));
}

export function summarizeGrades(components: readonly WeightedScore[]) {
  let gradedWeight = 0;
  let ungradedWeight = 0;
  let earnedPoints = 0;
  let ungradedCount = 0;

  for (const { bobot, nilai } of components) {
    if (nilai === null) {
      ungradedWeight += bobot;
      ungradedCount++;
    } else {
      gradedWeight += bobot;
      earnedPoints += (bobot * nilai) / 100;
    }
  }

  const worst = cleanDecimal(earnedPoints);
  const best = cleanDecimal(earnedPoints + ungradedWeight);
  return {
    totalWeight: cleanDecimal(gradedWeight + ungradedWeight),
    gradedWeight: cleanDecimal(gradedWeight),
    ungradedWeight: cleanDecimal(ungradedWeight),
    earnedPoints: worst,
    worst: { score: worst, grade: gradeForScore(worst) },
    best: { score: best, grade: gradeForScore(best) },
    isComplete: components.length > 0 && ungradedCount === 0,
  };
}

export function targetAverage(
  { earnedPoints, ungradedWeight }: Pick<ReturnType<typeof summarizeGrades>, 'earnedPoints' | 'ungradedWeight'>,
  target: Grade,
) {
  const remaining = cleanDecimal(target.minimum - earnedPoints);
  if (remaining <= 0) return { status: 'secured' } as const;
  if (remaining > ungradedWeight) return { status: 'unreachable' } as const;
  return { status: 'needed', average: cleanDecimal((remaining / ungradedWeight) * 100) } as const;
}

export function projectSemester(
  courses: readonly Pick<MataKuliah, 'id' | 'sks'>[],
  components: readonly (WeightedScore & Pick<KomponenNilai, 'mataKuliahId'>)[],
) {
  const byCourse = new Map<string, WeightedScore[]>();
  for (const component of components) {
    const entries = byCourse.get(component.mataKuliahId);
    if (entries) entries.push(component);
    else byCourse.set(component.mataKuliahId, [component]);
  }

  let completedSks = 0;
  let qualityPoints = 0;
  let incompleteCourses = 0;
  for (const course of courses) {
    const summary = summarizeGrades(byCourse.get(course.id) ?? []);
    if (!summary.isComplete) {
      incompleteCourses++;
      continue;
    }
    completedSks += course.sks;
    qualityPoints += summary.worst.grade.points * course.sks;
  }

  return {
    ip: completedSks > 0 ? qualityPoints / completedSks : null,
    completedSks,
    incompleteCourses,
  };
}

export const gradePresets = [
  {
    name: 'Tugas, Kuis, UTS, UAS',
    components: [
      { nama: 'Tugas', bobot: 20 },
      { nama: 'Kuis', bobot: 10 },
      { nama: 'UTS', bobot: 30 },
      { nama: 'UAS', bobot: 40 },
    ],
  },
  {
    name: 'UTS and UAS',
    components: [
      { nama: 'UTS', bobot: 40 },
      { nama: 'UAS', bobot: 60 },
    ],
  },
] as const;

// Course IDs match the shared sample courses.
export const sampleGradeComponents: KomponenNilai[] = [
  { mataKuliahId: 'c1', components: gradePresets[0].components, scores: [92, 84, 82, null] },
  { mataKuliahId: 'c2', components: gradePresets[0].components, scores: [90, 80, 82, 88] },
  { mataKuliahId: 'c3', components: gradePresets[1].components, scores: [75, 84] },
].flatMap(({ mataKuliahId, components, scores }) =>
  components.map((component, index) => ({
    ...component,
    id: `sample-grade-${mataKuliahId}-${index}`,
    nilai: scores[index],
    mataKuliahId,
    userId: '',
    createdAt: '',
    updatedAt: '',
  })),
);
