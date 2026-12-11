import type { Metadata } from 'next';
import { CourseManagement } from '@/components/sections/course-management';

export const metadata: Metadata = {
  title: 'Courses · Tugas Tracker',
  description: 'The courses you take this semester, with their SKS and task counts.',
};

export default function CourseManagementPage() {
  return <CourseManagement />;
}
