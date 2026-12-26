'use client';

import { useI18n } from '@/components/providers/preferences-provider';
import type { Locale } from '@/lib/i18n/types';

const LOCALES: readonly Locale[] = ['pt', 'en'];

export function LocaleControls() {
  const { locale, setLocale, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t.common.languageSwitchLabel}
      className="inline-flex h-9 shrink-0 items-center rounded-xl border border-line-strong bg-surface p-0.5 font-mono text-[11px] font-semibold tracking-wider text-ink shadow-xs"
    >
      {LOCALES.map((option) => {
        const active = locale === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => setLocale(option)}
            className={`inline-flex h-full shrink-0 items-center justify-center rounded-[9px] px-1.5 uppercase leading-none whitespace-nowrap transition sm:px-2.5 ${
              active
                ? 'bg-accent text-accent-ink shadow-xs'
                : 'text-ink-secondary hover:bg-elevated hover:text-ink'
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
