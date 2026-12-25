'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import type { ApiErrorResponse } from '@/types/media';

export interface EditableUserProfile {
  name: string;
  username: string;
  avatarUrl: string | null;
}

interface ProfileSettingsModalProps {
  isOpen: boolean;
  user: EditableUserProfile;
  onClose: () => void;
  onUpdated: (updated: EditableUserProfile) => void;
}

interface UpdatedProfilePayload {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
}

export function computeUserInitials(name: string, username: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((segment) => segment.length > 0);

  if (parts.length >= 2 && parts[0] && parts[1]) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }

  if (parts.length === 1 && parts[0] && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return username.slice(0, 2).toUpperCase();
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

interface ProfileSettingsModalContentProps {
  user: EditableUserProfile;
  onClose: () => void;
  onUpdated: (updated: EditableUserProfile) => void;
}

function ProfileSettingsModalContent({
  user,
  onClose,
  onUpdated,
}: ProfileSettingsModalContentProps) {
  const router = useRouter();
  const { t } = useI18n();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? '');
  const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSubmitting, onClose]);

  const trimmedName = name.trim();
  const trimmedAvatarUrl = avatarUrl.trim();
  const canRenderPreviewImage =
    trimmedAvatarUrl.length > 0 &&
    trimmedAvatarUrl.length <= 500 &&
    isValidHttpUrl(trimmedAvatarUrl) &&
    failedPreviewUrl !== trimmedAvatarUrl;

  const initials = computeUserInitials(trimmedName || user.name, user.username);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (trimmedName.length === 0) {
      setErrorMessage(t.profileModal.nameEmptyError);
      return;
    }

    if (trimmedName.length > 80) {
      setErrorMessage(t.profileModal.nameTooLongError);
      return;
    }

    if (trimmedAvatarUrl.length > 500) {
      setErrorMessage(t.profileModal.avatarTooLongError);
      return;
    }

    if (trimmedAvatarUrl.length > 0 && !isValidHttpUrl(trimmedAvatarUrl)) {
      setErrorMessage(t.profileModal.avatarProtocolError);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          avatarUrl: trimmedAvatarUrl.length === 0 ? null : trimmedAvatarUrl,
        }),
      });

      if (!response.ok) {
        let fallback = t.profileModal.saveFailed;
        try {
          const body = (await response.json()) as Partial<ApiErrorResponse>;
          const firstFieldError = body.error?.details
            ? Object.values(body.error.details)[0]?.[0]
            : undefined;
          if (firstFieldError) {
            fallback = firstFieldError;
          } else if (body.error?.message) {
            fallback = body.error.message;
          }
        } catch {
          // Ignore non-JSON error body
        }
        setErrorMessage(fallback);
        return;
      }

      const updated = (await response.json()) as UpdatedProfilePayload;
      onUpdated({
        name: updated.name,
        username: updated.username,
        avatarUrl: updated.avatarUrl,
      });
      router.refresh();
      onClose();
    } catch {
      setErrorMessage(t.profileModal.networkError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-settings-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="koma-modal-panel flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-line-strong bg-surface text-ink shadow-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-line bg-elevated/55 p-5">
          <div>
            <h2
              id="profile-settings-modal-title"
              className="font-display text-lg font-bold tracking-tight text-ink"
            >
              {t.profileModal.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              {t.profileModal.subtitle}
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label={t.profileModal.closeAria}
            className="rounded-lg border border-line bg-surface px-2.5 py-1.5 font-mono text-xs font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-50"
          >
            {t.common.escapeKey}
          </button>
        </div>

        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="flex flex-1 flex-col overflow-y-auto"
        >
          <div className="space-y-5 p-5">
            <div className="flex items-center gap-4 rounded-2xl border border-line bg-elevated/60 p-4">
              {canRenderPreviewImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={trimmedAvatarUrl}
                  alt={trimmedName || user.name}
                  onError={() => setFailedPreviewUrl(trimmedAvatarUrl)}
                  className="h-16 w-16 shrink-0 rounded-2xl border border-line-strong object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-accent/30 bg-accent-soft font-display text-lg font-bold tracking-tight text-accent">
                  {initials}
                </div>
              )}

              <div className="min-w-0 space-y-1">
                <p className="truncate font-display text-base font-bold text-ink">
                  {trimmedName || user.name}
                </p>
                <p className="truncate font-mono text-xs text-ink-secondary">
                  @{user.username}
                </p>
                <p className="text-[11px] text-ink-muted">
                  {t.profileModal.visibleAt}{' '}
                  <span className="font-mono font-medium text-ink">
                    /u/{user.username}
                  </span>
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="profile-name-input"
                  className="text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                >
                  {t.profileModal.nameLabel}
                </label>
                <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                  {name.trim().length} / 80
                </span>
              </div>
              <input
                id="profile-name-input"
                type="text"
                maxLength={80}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setErrorMessage(null);
                }}
                placeholder={t.profileModal.namePlaceholder}
                className="h-11 w-full rounded-xl border border-line bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted transition focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="profile-avatar-input"
                  className="text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                >
                  {t.profileModal.avatarLabel}
                </label>
                {avatarUrl.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarUrl('');
                      setFailedPreviewUrl(null);
                      setErrorMessage(null);
                    }}
                    className="text-xs font-medium text-accent transition hover:text-accent-hover"
                  >
                    {t.profileModal.clearAvatar}
                  </button>
                ) : null}
              </div>
              <input
                id="profile-avatar-input"
                type="url"
                maxLength={500}
                value={avatarUrl}
                onChange={(event) => {
                  setAvatarUrl(event.target.value);
                  setFailedPreviewUrl(null);
                  setErrorMessage(null);
                }}
                placeholder={t.profileModal.avatarPlaceholder}
                className="h-11 w-full rounded-xl border border-line bg-canvas px-3.5 font-mono text-xs text-ink placeholder:text-ink-muted transition focus:border-accent focus:outline-none"
              />
              {failedPreviewUrl === trimmedAvatarUrl &&
              trimmedAvatarUrl.length > 0 ? (
                <p className="text-[11px] text-accent">
                  {t.profileModal.avatarPreviewError}
                </p>
              ) : (
                <p className="text-[11px] leading-relaxed text-ink-muted">
                  {t.profileModal.avatarHint}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-line bg-elevated/45 px-3.5 py-2.5 text-xs leading-relaxed text-ink-secondary">
              {t.profileModal.publicUrlNotePrefix}{' '}
              <span className="font-mono font-semibold text-ink">
                /u/{user.username}
              </span>
              . {t.profileModal.publicUrlNoteSuffix}
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="rounded-xl border border-status-dropped/35 bg-status-dropped-soft px-3.5 py-2.5 text-xs font-medium text-status-dropped"
              >
                {errorMessage}
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line bg-elevated/45 px-5 py-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl border border-line bg-surface px-4 py-2 text-xs font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink disabled:opacity-50"
            >
              {t.profileModal.cancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-ink transition hover:bg-accent-hover disabled:opacity-60"
            >
              {isSubmitting ? t.profileModal.saving : t.profileModal.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ProfileSettingsModal({
  isOpen,
  user,
  onClose,
  onUpdated,
}: ProfileSettingsModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <ProfileSettingsModalContent
      key={`${user.name}:${user.avatarUrl ?? ''}`}
      user={user}
      onClose={onClose}
      onUpdated={onUpdated}
    />
  );
}
