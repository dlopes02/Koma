'use client';

import { useState } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';

export type PasswordStrengthLevel = 0 | 1 | 2 | 3 | 4;

export function evaluatePasswordStrength(password: string): PasswordStrengthLevel {
  if (password.length === 0) {
    return 0;
  }

  if (password.length < 8) {
    return 1;
  }

  let score = 1;

  if (password.length >= 12) {
    score += 1;
  }

  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) {
    score += 1;
  }

  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) {
    score += 1;
  } else if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) {
    score += 0.5;
  }

  const rounded = Math.min(4, Math.max(1, Math.floor(score)));
  return rounded as PasswordStrengthLevel;
}

interface PasswordInputProps {
  id: string;
  name?: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
  disabled?: boolean;
  showStrength?: boolean;
}

const STRENGTH_SEGMENT_CLASSES: Record<Exclude<PasswordStrengthLevel, 0>, string> = {
  1: 'bg-status-dropped',
  2: 'bg-gold',
  3: 'bg-status-watching',
  4: 'bg-status-completed',
};

const STRENGTH_TEXT_CLASSES: Record<Exclude<PasswordStrengthLevel, 0>, string> = {
  1: 'text-status-dropped',
  2: 'text-gold',
  3: 'text-status-watching',
  4: 'text-status-completed',
};

export function PasswordInput({
  id,
  name,
  value,
  onChange,
  placeholder,
  autoComplete,
  required,
  minLength,
  disabled,
  showStrength = false,
}: PasswordInputProps) {
  const { t } = useI18n();
  const [isVisible, setIsVisible] = useState(false);

  const strength = showStrength ? evaluatePasswordStrength(value) : 0;
  const activeStrength = strength !== 0 ? strength : null;

  const strengthLabels: Record<Exclude<PasswordStrengthLevel, 0>, string> = {
    1: t.auth.password.strengthWeak,
    2: t.auth.password.strengthFair,
    3: t.auth.password.strengthGood,
    4: t.auth.password.strengthStrong,
  };

  return (
    <div className="space-y-2">
      <div className="relative">
        <input
          id={id}
          name={name}
          type={isVisible ? 'text' : 'password'}
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          disabled={disabled}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="h-11 w-full rounded-xl border border-line-strong bg-surface pl-3.5 pr-11 text-sm text-ink placeholder:text-ink-muted transition focus:border-accent-bright focus:ring-2 focus:ring-accent-bright/30 focus:outline-none disabled:opacity-60 dark:bg-canvas/75"
        />

        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsVisible((prev) => !prev)}
          aria-label={
            isVisible
              ? t.auth.password.hidePasswordAria
              : t.auth.password.showPasswordAria
          }
          aria-pressed={isVisible}
          className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-secondary transition hover:bg-elevated hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-50"
        >
          {isVisible ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="h-4 w-4"
            >
              <path
                d="M3 3l14 14M8.6 8.65a2 2 0 002.75 2.75M6.1 6.23C4.3 7.36 2.98 9.02 2.4 10c1.25 2.17 4.02 5 7.6 5 1.48 0 2.84-.48 3.98-1.22M9.5 5.03c.17-.02.33-.03.5-.03 3.58 0 6.35 2.83 7.6 5-.44.77-1.15 1.78-2.12 2.66"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="h-4 w-4"
            >
              <path
                d="M2.4 10C3.65 7.83 6.42 5 10 5s6.35 2.83 7.6 5c-1.25 2.17-4.02 5-7.6 5s-6.35-2.83-7.6-5z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <circle
                cx="10"
                cy="10"
                r="2.4"
                stroke="currentColor"
                strokeWidth="1.6"
              />
            </svg>
          )}
        </button>
      </div>

      {showStrength && value.length > 0 && activeStrength !== null ? (
        <div className="space-y-1" aria-live="polite">
          <div className="grid grid-cols-4 gap-1.5">
            {([1, 2, 3, 4] as const).map((segment) => (
              <div
                key={segment}
                className={`h-1 rounded-full transition-colors ${
                  segment <= activeStrength
                    ? STRENGTH_SEGMENT_CLASSES[activeStrength]
                    : 'bg-elevated'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-ink-muted">{t.auth.password.strengthLabel}</span>
            <span
              className={`font-semibold ${STRENGTH_TEXT_CLASSES[activeStrength]}`}
            >
              {strengthLabels[activeStrength]}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
