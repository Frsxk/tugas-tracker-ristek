import type { Metadata } from 'next';
import { TaskManagement } from '@/components/sections/task-management';

export const metadata: Metadata = {
  title: 'Tasks · Tugas Tracker',
  description: 'Every assignment, grouped by how soon it is due.',
};

export default function TaskManagementPage() {
  return <TaskManagement />;
}
