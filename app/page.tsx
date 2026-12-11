import { FeatureGrid, type FeatureInfo } from '@/components/sections/feature-grid';
import { HeroSection } from '@/components/sections/hero';
import { ShapeLegend } from '@/components/sections/shape-legend';

const features: FeatureInfo[] = [
  {
    title: 'Courses',
    description: 'List every mata kuliah you take this semester with its SKS, so you can see your load at a glance.',
    href: '/course-management',
    icon: 'school',
  },
  {
    title: 'Tasks',
    description: 'Add assignments to a course with a due date. They sort themselves by what is due first.',
    href: '/task-management',
    icon: 'checklist',
  },
  {
    title: 'Board',
    description: 'Move work from not started to done, and watch the semester fill in.',
    href: '/task-tracker',
    icon: 'view_kanban',
  },
  {
    title: 'Grade calculator',
    description: 'Enter each component’s weight and score to see your standing, and what you need on the rest.',
    href: '/grade-calculator',
    icon: 'calculate',
  },
  {
    title: 'Absence tracker',
    description: 'Mark each meeting and see how many absences each course still allows.',
    href: '/absence-tracker',
    icon: 'event_available',
  },
];

export default function HomePage() {
  return (
    <div className="flex flex-col gap-16 sm:gap-24">
      <HeroSection />
      <ShapeLegend />
      <FeatureGrid features={features} />
    </div>
  );
}
