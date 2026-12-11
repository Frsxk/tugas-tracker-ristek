import type { Metadata } from 'next';
import { TaskTracker } from '@/components/sections/task-tracker';

export const metadata: Metadata = {
  title: 'Board · Tugas Tracker',
  description: 'Move tasks from not started to done and see how much of the semester is finished.',
};

export default function TaskTrackerPage() {
  return <TaskTracker />;
}
