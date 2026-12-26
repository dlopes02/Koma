'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { dictionaries, getIntlLocale } from '@/lib/i18n/dictionaries';
import type { Dictionary, Locale, ThemeMode } from '@/lib/i18n/types';

export const THEME_STORAGE_KEY = 'koma-theme';
export const LOCALE_STORAGE_KEY = 'koma-locale';
const PREFERENCES_EVENT = 'koma:preferences-change';

const DEFAULT_THEME: ThemeMode = 'dark';
const DEFAULT_LOCALE: Locale = 'pt';

function readStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') {
    return DEFAULT_THEME;
  }
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_THEME;
}

function readStoredLocale(): Locale {
  if (typeof window === 'undefined') {
    return DEFAULT_LOCALE;
  }
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (raw === 'pt' || raw === 'en') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_LOCALE;
}

function subscribePreferences(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === THEME_STORAGE_KEY ||
      event.key === LOCALE_STORAGE_KEY
    ) {
      onStoreChange();
    }
  };

  window.addEventListener('storage', handleStorage);
  window.addEventListener(PREFERENCES_EVENT, onStoreChange);

  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(PREFERENCES_EVENT, onStoreChange);
  };
}

function applyThemeToDocument(theme: ThemeMode) {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  root.dataset.theme = theme;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

function applyLocaleToDocument(locale: Locale) {
  if (typeof document === 'undefined') {
    return;
  }
  document.documentElement.lang = locale;
}

interface PreferencesContextValue {
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: Dictionary;
  intlLocale: string;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

/**
 * Every consumer subscribes with its own server snapshot. A Suspense boundary
 * that hydrates after the stored preference was applied must still render the
 * server default on its first pass, or React reports a hydration mismatch.
 */
function useStoredTheme(): ThemeMode {
  return useSyncExternalStore<ThemeMode>(
    subscribePreferences,
    readStoredTheme,
    () => DEFAULT_THEME,
  );
}

function useStoredLocale(): Locale {
  return useSyncExternalStore<Locale>(
    subscribePreferences,
    readStoredLocale,
    () => DEFAULT_LOCALE,
  );
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const theme = useStoredTheme();
  const locale = useStoredLocale();

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    applyLocaleToDocument(locale);
  }, [locale]);

  const setTheme = useCallback((next: ThemeMode) => {
    applyThemeToDocument(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage write failures
    }
    window.dispatchEvent(new Event(PREFERENCES_EVENT));
  }, []);

  const toggleTheme = useCallback(() => {
    const current = readStoredTheme();
    setTheme(current === 'dark' ? 'light' : 'dark');
  }, [setTheme]);

  const setLocale = useCallback((next: Locale) => {
    applyLocaleToDocument(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage write failures
    }
    window.dispatchEvent(new Event(PREFERENCES_EVENT));
  }, []);

  const toggleLocale = useCallback(() => {
    const current = readStoredLocale();
    setLocale(current === 'pt' ? 'en' : 'pt');
  }, [setLocale]);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      theme,
      setTheme,
      toggleTheme,
      locale,
      setLocale,
      toggleLocale,
      t: dictionaries[locale],
      intlLocale: getIntlLocale(locale),
    }),
    [locale, setLocale, setTheme, theme, toggleLocale, toggleTheme],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) {
    return {
      theme: DEFAULT_THEME,
      setTheme: () => {},
      toggleTheme: () => {},
      locale: DEFAULT_LOCALE,
      setLocale: () => {},
      toggleLocale: () => {},
      t: dictionaries[DEFAULT_LOCALE],
      intlLocale: getIntlLocale(DEFAULT_LOCALE),
    };
  }
  return context;
}

export function useTheme() {
  const { setTheme, toggleTheme } = usePreferences();
  const theme = useStoredTheme();
  return { theme, setTheme, toggleTheme };
}

export function useI18n() {
  const { setLocale, toggleLocale } = usePreferences();
  const locale = useStoredLocale();
  return {
    locale,
    setLocale,
    toggleLocale,
    t: dictionaries[locale],
    intlLocale: getIntlLocale(locale),
  };
}
