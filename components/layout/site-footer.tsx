export function SiteFooter() {
  return (
    <footer className="px-4 pb-28 pt-10 sm:px-6 md:pb-10 lg:px-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 border-t border-outline-variant pt-6 text-on-surface-variant sm:flex-row sm:items-center sm:justify-between">
        <p className="type-body-md">
          <span className="font-semibold text-on-surface">Tugas Tracker</span> · courses, tasks and deadlines in one
          place.
        </p>
        <p className="type-body-md">© {new Date().getFullYear()} Frsxk</p>
      </div>
    </footer>
  );
}
