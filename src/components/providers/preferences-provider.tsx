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
import type { Dictionary, Locale } from '@/lib/i18n/types';

export const LOCALE_STORAGE_KEY = 'koma-locale';
const PREFERENCES_EVENT = 'koma:preferences-change';

const DEFAULT_LOCALE: Locale = 'pt';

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
      event.key === null || event.key === LOCALE_STORAGE_KEY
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

function applyLocaleToDocument(locale: Locale) {
  if (typeof document === 'undefined') {
    return;
  }
  document.documentElement.lang = locale;
}

interface PreferencesContextValue {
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
function useStoredLocale(): Locale {
  return useSyncExternalStore<Locale>(
    subscribePreferences,
    readStoredLocale,
    () => DEFAULT_LOCALE,
  );
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const locale = useStoredLocale();

  useEffect(() => {
    applyLocaleToDocument(locale);
  }, [locale]);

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
      locale,
      setLocale,
      toggleLocale,
      t: dictionaries[locale],
      intlLocale: getIntlLocale(locale),
    }),
    [locale, setLocale, toggleLocale],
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
      locale: DEFAULT_LOCALE,
      setLocale: () => {},
      toggleLocale: () => {},
      t: dictionaries[DEFAULT_LOCALE],
      intlLocale: getIntlLocale(DEFAULT_LOCALE),
    };
  }
  return context;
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
