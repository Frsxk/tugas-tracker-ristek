'use client';

import { useEffect, useState } from 'react';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  isLoggedIn: boolean;
  /** False until localStorage has been read, so pages don't flash sample data. */
  ready: boolean;
}

/** Hydration-safe hook for reading auth state from localStorage. */
export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ user: null, isLoggedIn: false, ready: false });

  useEffect(() => {
    let next: AuthState = { user: null, isLoggedIn: false, ready: true };
    try {
      const raw = localStorage.getItem('user');
      if (raw) next = { user: JSON.parse(raw) as User, isLoggedIn: true, ready: true };
    } catch {
      localStorage.removeItem('user');
    }
    // Reading localStorage is only possible after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(next);
  }, []);

  return state;
}
