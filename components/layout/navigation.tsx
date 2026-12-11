'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Icon } from '@/components/ui/icon';
import { api } from '@/lib/api';
import { NAV_LINKS } from '@/lib/nav-links';
import { useAuth } from '@/lib/use-auth';

function Logo({ size = 40 }: { size?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-shape-md bg-surface-container-lowest"
      style={{ width: size, height: size }}
    >
      <Image src="/logo.png" alt="" width={size * 2} height={size * 2} className="scale-[1.7]" loading="eager" />
    </span>
  );
}

function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const system = window.matchMedia('(prefers-color-scheme: dark)').matches;
    // The theme is only knowable in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDark(root.classList.contains('dark') || (!root.classList.contains('light') && system));
  }, []);

  const toggle = () => {
    const next = !dark;
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(next ? 'dark' : 'light');
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {}
    setDark(next);
  };

  const label = dark ? 'Switch to light theme' : 'Switch to dark theme';
  return (
    <button type="button" onClick={toggle} className="icon-btn" aria-label={label} title={label}>
      <Icon name={dark ? 'light_mode' : 'dark_mode'} />
    </button>
  );
}

function AccountButton({ placement }: { placement: 'rail' | 'bar' }) {
  const router = useRouter();
  const { user, isLoggedIn, ready } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const logout = async () => {
    setOpen(false);
    try {
      await api.logout();
    } catch {
      // The token is already cleared locally; the server call is best effort.
    }
    localStorage.removeItem('user');
    toast('Logged out');
    router.push('/login');
    router.refresh();
  };

  if (!ready) return <span className="h-10 w-10" />;

  if (!isLoggedIn) {
    return placement === 'rail' ? (
      <Link href="/login" className="icon-btn" aria-label="Log in" title="Log in">
        <Icon name="login" />
      </Link>
    ) : (
      <Link href="/login" className="btn btn-filled h-10 px-4 text-sm">
        Log in
      </Link>
    );
  }

  const initial = user?.name?.trim().charAt(0).toUpperCase() || '?';
  const menuPosition = placement === 'rail' ? 'left-full bottom-0 ml-3' : 'right-0 top-full mt-2';

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account: ${user?.name ?? ''}`}
        className="state-layer grid h-10 w-10 place-items-center rounded-full bg-tertiary-container font-semibold text-on-tertiary-container"
      >
        {initial}
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute z-40 w-60 overflow-hidden rounded-shape-lg bg-surface-container py-2 shadow-[0_2px_6px_2px_rgb(0_0_0/0.15),0_1px_2px_rgb(0_0_0/0.3)] ${menuPosition}`}
        >
          <div className="px-4 pb-3 pt-2">
            <p className="type-title-md truncate text-on-surface">{user?.name}</p>
            {user?.email && <p className="type-body-md truncate text-on-surface-variant">{user.email}</p>}
          </div>
          <div className="mx-4 h-px bg-outline-variant" />
          <button
            type="button"
            role="menuitem"
            onClick={logout}
            className="state-layer mt-2 flex h-12 w-full items-center gap-3 px-4 text-left text-on-surface"
          >
            <Icon name="logout" className="text-on-surface-variant" />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

const isActive = (pathname: string, href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

/** MD3 navigation rail for medium and larger windows. */
export function NavigationRail() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-y-0 left-0 z-30 hidden w-24 flex-col items-center bg-surface-container-low py-6 md:flex"
    >
      <Link href="/" aria-label="Tugas Tracker home" className="rounded-shape-md">
        <Logo size={44} />
      </Link>
      <ul className="mt-8 flex flex-col gap-3">
        {NAV_LINKS.map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className="group flex w-16 flex-col items-center gap-1 rounded-shape-md"
              >
                <span
                  className={`state-layer grid h-8 w-14 place-items-center rounded-full transition-colors duration-200 ${
                    active ? 'bg-secondary-container text-on-secondary-container' : 'text-on-surface-variant'
                  }`}
                >
                  <Icon name={link.icon} filled={active} />
                </span>
                <span
                  className={`type-label-md tracking-normal ${active ? 'text-on-surface' : 'text-on-surface-variant'}`}
                >
                  {link.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-auto flex flex-col items-center gap-3">
        <ThemeToggle />
        <AccountButton placement="rail" />
      </div>
    </nav>
  );
}

/** MD3 small top app bar for compact windows. Gains a container color once scrolled. */
export function TopAppBar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-30 flex h-16 items-center justify-between gap-2 px-4 transition-colors duration-200 md:hidden ${
        scrolled ? 'bg-surface-container' : 'bg-surface'
      }`}
    >
      <Link href="/" className="flex items-center gap-3 rounded-shape-md">
        <Logo size={36} />
        <span className="type-title-lg text-on-surface">Tugas Tracker</span>
      </Link>
      <div className="flex items-center gap-1">
        <ThemeToggle />
        <AccountButton placement="bar" />
      </div>
    </header>
  );
}

/** MD3 navigation bar, pinned to the bottom on compact windows. */
export function NavigationBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 bg-surface-container pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid h-20 grid-cols-5">
        {NAV_LINKS.filter((link) => link.compact).map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <li key={link.href} className="flex">
              <Link
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className="flex flex-1 flex-col items-center justify-center gap-1"
              >
                <span
                  className={`state-layer grid h-8 w-14 place-items-center rounded-full transition-colors duration-200 ${
                    active ? 'bg-secondary-container text-on-secondary-container' : 'text-on-surface-variant'
                  }`}
                >
                  <Icon name={link.icon} filled={active} />
                </span>
                <span
                  className={`type-label-md tracking-normal ${active ? 'text-on-surface' : 'text-on-surface-variant'}`}
                >
                  {link.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
