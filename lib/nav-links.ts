export const NAV_LINKS = [
  // The phone navigation bar fits five destinations, so Home stays on the rail;
  // on phones the logo in the top app bar leads home.
  { href: '/', label: 'Home', icon: 'home', compact: false },
  { href: '/course-management', label: 'Courses', icon: 'school', compact: true },
  { href: '/task-management', label: 'Tasks', icon: 'checklist', compact: true },
  { href: '/task-tracker', label: 'Board', icon: 'view_kanban', compact: true },
  { href: '/grade-calculator', label: 'Grades', icon: 'calculate', compact: true },
  { href: '/absence-tracker', label: 'Absences', icon: 'event_available', compact: true },
] as const;
