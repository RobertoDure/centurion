import { useCallback, useEffect, useState } from 'react';

import {
  applyTheme,
  nextPreference,
  readStoredPreference,
  resolveTheme,
  storePreference,
  systemTheme,
} from '../lib/theme';
import type { ResolvedTheme, ThemePreference } from '../lib/theme';

export interface UseThemeResult {
  /** What the user chose: 'system', 'light' or 'dark'. */
  preference: ThemePreference;
  /** What is actually painted right now. */
  resolved: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
  /** Advance system -> light -> dark, the toggle's action. */
  cycle: () => void;
}

/**
 * Reads the preference the inline bootstrap already applied, keeps <html> in
 * sync with it, and follows the OS while the preference is 'system'.
 */
export function useTheme(): UseThemeResult {
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredPreference);
  const [resolved, setResolved] = useState<ResolvedTheme>(() => resolveTheme(preference));

  // Follow the OS while the user has not chosen a side.
  useEffect(() => {
    if (preference !== 'system') return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setResolved(systemTheme());
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [preference]);

  // The single place that touches the DOM, so every entry point stays consistent.
  useEffect(() => {
    applyTheme(resolved);
  }, [resolved]);

  const setPreference = useCallback((next: ThemePreference) => {
    storePreference(next);
    setPreferenceState(next);
    setResolved(resolveTheme(next));
  }, []);

  const cycle = useCallback(() => {
    setPreferenceState((current) => {
      const next = nextPreference(current);
      storePreference(next);
      setResolved(resolveTheme(next));
      return next;
    });
  }, []);

  return { preference, resolved, setPreference, cycle };
}
