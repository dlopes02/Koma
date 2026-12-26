'use client';

import { useI18n, useTheme } from '@/components/providers/preferences-provider';
import type { Locale } from '@/lib/i18n/types';

interface ThemeLocaleControlsProps {
  compact?: boolean;
}

const LOCALES: readonly Locale[] = ['pt', 'en'];

export function ThemeLocaleControls({
  compact = false,
}: ThemeLocaleControlsProps) {
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale, t } = useI18n();

  const isDark = theme === 'dark';
  const themeAriaLabel = isDark
    ? t.common.switchToLight
    : t.common.switchToDark;

  return (
    <div className="inline-flex h-9 shrink-0 items-center gap-1 sm:gap-1.5">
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

      <button
        type="button"
        onClick={toggleTheme}
        title={themeAriaLabel}
        aria-label={themeAriaLabel}
        className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-surface text-xs font-medium leading-none whitespace-nowrap text-ink shadow-xs transition hover:border-accent-bright/70 hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
          compact ? 'w-8 px-0 sm:w-9' : 'px-3'
        }`}
      >
        {isDark ? (
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            className="h-4 w-4 shrink-0 text-gold"
          >
            <circle
              cx="10"
              cy="10"
              r="3.6"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path
              d="M10 2.5v1.8M10 15.7v1.8M17.5 10h-1.8M4.3 10H2.5M15.3 4.7l-1.3 1.3M6 14l-1.3 1.3M15.3 15.3L14 14M6 6L4.7 4.7"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            className="h-4 w-4 shrink-0 text-accent"
          >
            <path
              d="M16.2 12.2A6.5 6.5 0 0 1 7.8 3.8a6.6 6.6 0 1 0 8.4 8.4Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {!compact ? (
          <span className="hidden text-[11px] font-semibold sm:inline">
            {isDark ? t.common.lightModeShort : t.common.darkModeShort}
          </span>
        ) : null}
      </button>
    </div>
  );
}
