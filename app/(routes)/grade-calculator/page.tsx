import type { Metadata } from 'next';
import { GradeCalculator } from '@/components/sections/grade-calculator';

export const metadata: Metadata = {
  title: 'Grades · Tugas Tracker',
  description: 'Calculate course grades, plan target scores, and project your semester IP.',
};

export default function GradeCalculatorPage() {
  return <GradeCalculator />;
}
