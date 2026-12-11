import type { Metadata } from 'next';
import { AbsenceTracker } from '@/components/sections/absence-tracker';

export const metadata: Metadata = {
  title: 'Absences · Tugas Tracker',
  description: 'Mark each pertemuan and see how many absences you have left in every course.',
};

export default function AbsenceTrackerPage() {
  return <AbsenceTracker />;
}
