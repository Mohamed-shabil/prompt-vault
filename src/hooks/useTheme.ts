import { useCallback, useEffect, useState } from 'react';
import type { ThemePreference } from '@/types';

const THEME_KEY = 'prompt-vault:theme';

function applyTheme(pref: ThemePreference): void {
  const root = document.documentElement;
  if (pref === 'system') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', pref);
  }
}

/**
 * Reads and persists the user's theme preference. Defaults to following the OS
 * setting; the toggle cycles light -> dark -> system.
 */
export function useTheme(): {
  preference: ThemePreference;
  setPreference: (pref: ThemePreference) => void;
  cycle: () => void;
} {
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  useEffect(() => {
    let active = true;
    void chrome.storage.local.get(THEME_KEY).then((result) => {
      if (!active) return;
      const stored = result[THEME_KEY] as ThemePreference | undefined;
      const pref = stored ?? 'system';
      setPreferenceState(pref);
      applyTheme(pref);
    });
    return () => {
      active = false;
    };
  }, []);

  const setPreference = useCallback((pref: ThemePreference) => {
    setPreferenceState(pref);
    applyTheme(pref);
    void chrome.storage.local.set({ [THEME_KEY]: pref });
  }, []);

  const cycle = useCallback(() => {
    setPreferenceState((current) => {
      const next: ThemePreference =
        current === 'light'
          ? 'dark'
          : current === 'dark'
            ? 'system'
            : 'light';
      applyTheme(next);
      void chrome.storage.local.set({ [THEME_KEY]: next });
      return next;
    });
  }, []);

  return { preference, setPreference, cycle };
}
