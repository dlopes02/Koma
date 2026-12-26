'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { PasswordInput } from '@/components/auth/password-input';
import { useI18n } from '@/components/providers/preferences-provider';
import {
  SPRING_MODAL,
  SlidingTabPill,
} from '@/components/shared/motion-primitives';
import { authClient } from '@/lib/auth-client';
import type { ApiErrorResponse } from '@/types/media';

export interface EditableUserProfile {
  name: string;
  username: string;
  avatarUrl: string | null;
  bio: string | null;
}

interface ProfileSettingsModalProps {
  isOpen: boolean;
  user: EditableUserProfile;
  hasPassword?: boolean;
  onClose: () => void;
  onUpdated: (updated: EditableUserProfile) => void;
}

interface UpdatedProfilePayload {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  bio: string | null;
}

type SettingsTab = 'profile' | 'security' | 'data';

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

function extractFilenameFromDisposition(
  disposition: string | null,
  fallback: string,
): string {
  if (!disposition) {
    return fallback;
  }
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  return match?.[1]?.trim() || fallback;
}

function SettingsTabIcon({ tab }: { tab: SettingsTab }) {
  if (tab === 'profile') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 18 18"
        fill="none"
        className="h-4 w-4 shrink-0"
      >
        <circle
          cx="9"
          cy="6.25"
          r="3"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M3.5 15c1.1-2.4 3-3.5 5.5-3.5s4.4 1.1 5.5 3.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (tab === 'security') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 18 18"
        fill="none"
        className="h-4 w-4 shrink-0"
      >
        <path
          d="M9 2.5L14.5 4.8v4.1c0 3.3-2.3 5.7-5.5 6.6-3.2-.9-5.5-3.3-5.5-6.6V4.8L9 2.5Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 18 18"
      fill="none"
      className="h-4 w-4 shrink-0"
    >
      <path
        d="M9 3v8.5M6 8.5L9 11.5l3-3M3.5 13.5v.75A1.25 1.25 0 0 0 4.75 15.5h8.5a1.25 1.25 0 0 0 1.25-1.25v-.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface ProfileSettingsModalContentProps {
  user: EditableUserProfile;
  hasPassword: boolean;
  onClose: () => void;
  onUpdated: (updated: EditableUserProfile) => void;
}

function ProfileSettingsModalContent({
  user,
  hasPassword,
  onClose,
  onUpdated,
}: ProfileSettingsModalContentProps) {
  const router = useRouter();
  const { t } = useI18n();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  // Tab 1 — Profile state
  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? '');
  const [bio, setBio] = useState(user.bio ?? '');
  const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Tab 2 — Security state (Change Password + Delete Account)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const [deletePassword, setDeletePassword] = useState('');
  const [deleteUsernameConfirm, setDeleteUsernameConfirm] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Tab 3 — Data & Export state
  const [downloadingFormat, setDownloadingFormat] = useState<
    'json' | 'csv' | null
  >(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

  const isBusy =
    isSavingProfile ||
    isUpdatingPassword ||
    isDeletingAccount ||
    downloadingFormat !== null;

  useEffect(() => {
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isBusy) {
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
  }, [isBusy, onClose]);

  const trimmedName = name.trim();
  const trimmedAvatarUrl = avatarUrl.trim();
  const trimmedBio = bio.trim();

  const canRenderPreviewImage =
    trimmedAvatarUrl.length > 0 &&
    trimmedAvatarUrl.length <= 500 &&
    isValidHttpUrl(trimmedAvatarUrl) &&
    failedPreviewUrl !== trimmedAvatarUrl;

  const initials = computeUserInitials(trimmedName || user.name, user.username);

  async function handleProfileSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);

    if (trimmedName.length === 0) {
      setProfileError(t.profileModal.nameEmptyError);
      return;
    }

    if (trimmedName.length > 80) {
      setProfileError(t.profileModal.nameTooLongError);
      return;
    }

    if (trimmedAvatarUrl.length > 500) {
      setProfileError(t.profileModal.avatarTooLongError);
      return;
    }

    if (trimmedAvatarUrl.length > 0 && !isValidHttpUrl(trimmedAvatarUrl)) {
      setProfileError(t.profileModal.avatarProtocolError);
      return;
    }

    if (trimmedBio.length > 160) {
      setProfileError(t.profileModal.bio.tooLongError);
      return;
    }

    setIsSavingProfile(true);
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          avatarUrl: trimmedAvatarUrl.length === 0 ? null : trimmedAvatarUrl,
          bio: trimmedBio.length === 0 ? null : trimmedBio,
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
        setProfileError(fallback);
        return;
      }

      const updated = (await response.json()) as UpdatedProfilePayload;
      onUpdated({
        name: updated.name,
        username: updated.username,
        avatarUrl: updated.avatarUrl,
        bio: updated.bio,
      });
      router.refresh();
      onClose();
    } catch {
      setProfileError(t.profileModal.networkError);
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleChangePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword.length < 8) {
      setPasswordError(t.profileModal.security.passwordShortError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(t.profileModal.security.passwordMismatchError);
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordError(t.profileModal.security.passwordSameError);
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const result = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });

      if (result.error) {
        const nested = (
          result.error as { error?: { message?: string } }
        ).error;
        setPasswordError(
          result.error.message ||
            nested?.message ||
            t.profileModal.security.passwordUpdateFailed,
        );
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess(t.profileModal.security.passwordUpdatedSuccess);
    } catch {
      setPasswordError(t.profileModal.security.passwordUpdateFailed);
    } finally {
      setIsUpdatingPassword(false);
    }
  }

  async function handleDeleteAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDeleteError(null);

    if (hasPassword) {
      if (!deletePassword) {
        setDeleteError(t.profileModal.security.deletePasswordRequired);
        return;
      }
    } else {
      const normalizedConfirm = deleteUsernameConfirm
        .trim()
        .replace(/^@/, '')
        .toLowerCase();
      if (normalizedConfirm !== user.username.toLowerCase()) {
        setDeleteError(t.profileModal.security.deleteUsernameMismatch);
        return;
      }
    }

    setIsDeletingAccount(true);
    try {
      const result = hasPassword
        ? await authClient.deleteUser({
            password: deletePassword,
          })
        : await authClient.deleteUser();

      if (result.error) {
        const rawCode =
          'code' in result.error && typeof result.error.code === 'string'
            ? result.error.code
            : '';
        const nested = (
          result.error as { error?: { message?: string; code?: string } }
        ).error;
        const errorCode = rawCode || nested?.code || '';
        const rawMessage = result.error.message || nested?.message || '';

        if (
          !hasPassword &&
          (errorCode === 'SESSION_EXPIRED' ||
            /fresh|session expired/i.test(rawMessage))
        ) {
          setDeleteError(t.profileModal.security.deleteSessionExpiredError);
          return;
        }

        setDeleteError(
          rawMessage || t.profileModal.security.deleteAccountFailed,
        );
        return;
      }

      await authClient.signOut().catch(() => {
        // Session may already be removed server-side upon user deletion
      });
      onClose();
      router.push('/');
      router.refresh();
    } catch {
      setDeleteError(t.profileModal.security.deleteAccountFailed);
    } finally {
      setIsDeletingAccount(false);
    }
  }

  async function handleExport(format: 'json' | 'csv') {
    setExportError(null);
    setExportSuccess(null);
    setDownloadingFormat(format);

    try {
      const response = await fetch(`/api/entries/export?format=${format}`, {
        method: 'GET',
      });

      if (!response.ok) {
        let message = t.profileModal.dataTab.exportFailed;
        try {
          const body = (await response.json()) as Partial<ApiErrorResponse>;
          if (body.error?.message) {
            message = body.error.message;
          }
        } catch {
          // Ignore non-JSON error body
        }
        setExportError(message);
        return;
      }

      const blob = await response.blob();
      const dateStamp = new Date().toISOString().slice(0, 10);
      const filename = extractFilenameFromDisposition(
        response.headers.get('Content-Disposition'),
        `koma-library-${dateStamp}.${format}`,
      );

      const objectUrl = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(objectUrl);

      setExportSuccess(t.profileModal.dataTab.exportSuccess);
    } catch {
      setExportError(t.profileModal.dataTab.exportFailed);
    } finally {
      setDownloadingFormat(null);
    }
  }

  const tabHeadings: Record<SettingsTab, { title: string; subtitle: string }> =
    {
      profile: {
        title: t.profileModal.title,
        subtitle: t.profileModal.subtitle,
      },
      security: {
        title: t.profileModal.securityTitle,
        subtitle: t.profileModal.securitySubtitle,
      },
      data: {
        title: t.profileModal.dataTitle,
        subtitle: t.profileModal.dataSubtitle,
      },
    };
  const tabHeading = tabHeadings[activeTab];

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'profile', label: t.profileModal.tabs.profile },
    { id: 'security', label: t.profileModal.tabs.security },
    { id: 'data', label: t.profileModal.tabs.data },
  ];

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-settings-modal-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-md sm:items-center sm:p-4 dark:bg-black/75"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isBusy) {
          onClose();
        }
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.97 }}
        transition={SPRING_MODAL}
        className="velvet-surface flex max-h-[92dvh] w-full min-w-0 max-w-3xl flex-col overflow-hidden rounded-t-3xl border-line-strong text-ink shadow-2xl sm:rounded-3xl"
      >
        {/* Top Modal Header */}
        <div className="min-w-0 border-b border-line bg-elevated/45 px-4 pb-4 pt-5 sm:px-6">
          <div className="flex min-w-0 items-start justify-between gap-3 sm:gap-4">
            <div className="min-w-0 flex-1">
              <h2
                id="profile-settings-modal-title"
                className="font-display text-lg font-extrabold tracking-tight text-ink sm:text-xl"
              >
                {tabHeading.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                {tabHeading.subtitle}
              </p>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              disabled={isBusy}
              onClick={onClose}
              aria-label={t.profileModal.closeAria}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface p-0 text-xs font-semibold leading-none text-ink shadow-xs transition hover:border-accent-bright/60 hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-50 sm:w-auto sm:px-3"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                className="h-4 w-4 sm:hidden"
              >
                <path
                  d="M4 4l8 8M12 4l-8 8"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              <span className="hidden font-mono sm:inline">
                {t.common.escapeKey}
              </span>
            </button>
          </div>

          {/* Mobile Horizontal Sliding Tabs (< md) */}
          <div
            role="tablist"
            aria-label={t.profileModal.tabs.ariaLabel}
            className="no-scrollbar mt-4 flex h-10 w-full min-w-0 max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-line-strong bg-canvas p-1 md:hidden"
          >
            {tabs.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`settings-mobile-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`settings-panel-${tab.id}`}
                  disabled={isBusy}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative inline-flex h-full flex-1 shrink-0 items-center justify-center rounded-lg px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 sm:px-3 sm:text-xs ${
                    isSelected
                      ? 'text-accent-ink'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {isSelected ? (
                    <SlidingTabPill
                      layoutId="settings-mobile-tab-pill"
                      className="absolute inset-0 rounded-lg bg-accent shadow-xs"
                    />
                  ) : null}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body: Desktop Left Sidebar + Spacious Right Content */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col md:flex-row">
          {/* Desktop Vertical Sidebar Navigation */}
          <aside className="hidden w-[216px] shrink-0 border-r border-line bg-elevated/25 p-4 md:flex md:flex-col md:justify-between">
            <div
              role="tablist"
              aria-orientation="vertical"
              aria-label={t.profileModal.tabs.ariaLabel}
              className="space-y-1.5"
            >
              {tabs.map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`settings-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`settings-panel-${tab.id}`}
                    disabled={isBusy}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold leading-none transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                      isSelected
                        ? 'text-accent-ink'
                        : 'text-ink-secondary hover:bg-surface/80 hover:text-ink'
                    }`}
                  >
                    {isSelected ? (
                      <SlidingTabPill
                        layoutId="settings-desktop-tab-pill"
                        className="absolute inset-0 rounded-xl bg-accent shadow-xs"
                      />
                    ) : null}
                    <span className="relative z-10">
                      <SettingsTabIcon tab={tab.id} />
                    </span>
                    <span className="relative z-10 truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-line bg-surface/70 px-3 py-2.5 text-[11px] text-ink-muted">
              <p className="truncate font-mono font-semibold text-ink">
                @{user.username}
              </p>
              <p className="mt-0.5 truncate">/u/{user.username}</p>
            </div>
          </aside>

          {/* Active Section Content */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            {activeTab === 'profile' ? (
              <form
                id="settings-panel-profile"
                role="tabpanel"
                aria-labelledby="settings-tab-profile"
                onSubmit={(event) => void handleProfileSubmit(event)}
                className="flex min-h-0 flex-1 flex-col"
              >
                <div className="min-w-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
                  <div className="flex min-w-0 items-start gap-3.5 rounded-2xl border border-line bg-elevated/55 p-3.5 sm:gap-4 sm:p-4">
                    {canRenderPreviewImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={trimmedAvatarUrl}
                        alt={trimmedName || user.name}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedPreviewUrl(trimmedAvatarUrl)}
                        className="h-14 w-14 shrink-0 rounded-2xl border border-line-strong object-cover sm:h-16 sm:w-16"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-accent/35 bg-accent-soft font-display text-lg font-bold tracking-tight text-accent-bright sm:h-16 sm:w-16">
                        {initials}
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate font-display text-base font-bold text-ink">
                        {trimmedName || user.name}
                      </p>
                      <p className="truncate font-mono text-xs text-ink-secondary">
                        @{user.username}
                      </p>
                      <p
                        className={`line-clamp-2 whitespace-pre-line break-words text-xs leading-relaxed ${
                          trimmedBio.length > 0
                            ? 'text-ink-secondary'
                            : 'italic text-ink-muted'
                        }`}
                      >
                        {trimmedBio.length > 0
                          ? trimmedBio
                          : t.profileModal.bio.previewEmpty}
                      </p>
                      <p className="break-all pt-0.5 text-[11px] text-ink-muted">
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
                        {trimmedName.length} / 80
                      </span>
                    </div>
                    <input
                      id="profile-name-input"
                      type="text"
                      maxLength={80}
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value);
                        setProfileError(null);
                      }}
                      placeholder={t.profileModal.namePlaceholder}
                      className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted transition focus:border-accent-bright focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="profile-bio-textarea"
                        className="text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                      >
                        {t.profileModal.bio.label}
                      </label>
                      <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                        {bio.length} / 160
                      </span>
                    </div>
                    <textarea
                      id="profile-bio-textarea"
                      rows={3}
                      maxLength={160}
                      value={bio}
                      onChange={(event) => {
                        setBio(event.target.value);
                        setProfileError(null);
                      }}
                      placeholder={t.profileModal.bio.placeholder}
                      className="w-full resize-none rounded-xl border border-line-strong bg-canvas px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted transition focus:border-accent-bright focus:outline-none"
                    />
                    <p className="text-[11px] leading-relaxed text-ink-muted">
                      {t.profileModal.bio.hint}
                    </p>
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
                            setProfileError(null);
                          }}
                          className="text-xs font-semibold text-accent-bright transition hover:underline"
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
                        setProfileError(null);
                      }}
                      placeholder={t.profileModal.avatarPlaceholder}
                      className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3.5 font-mono text-xs text-ink placeholder:text-ink-muted transition focus:border-accent-bright focus:outline-none"
                    />
                    {failedPreviewUrl === trimmedAvatarUrl &&
                    trimmedAvatarUrl.length > 0 ? (
                      <p className="text-[11px] text-accent-bright">
                        {t.profileModal.avatarPreviewError}
                      </p>
                    ) : (
                      <p className="text-[11px] leading-relaxed text-ink-muted">
                        {t.profileModal.avatarHint}
                      </p>
                    )}
                  </div>

                  <div className="break-words rounded-xl border border-line bg-elevated/45 px-3.5 py-2.5 text-xs leading-relaxed text-ink-secondary">
                    {t.profileModal.publicUrlNotePrefix}{' '}
                    <span className="break-all font-mono font-semibold text-ink">
                      /u/{user.username}
                    </span>
                    . {t.profileModal.publicUrlNoteSuffix}
                  </div>

                  {profileError ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-status-dropped/35 bg-status-dropped-soft px-3.5 py-2.5 text-xs font-medium text-status-dropped"
                    >
                      {profileError}
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-line bg-elevated/45 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:py-4">
                  <button
                    type="button"
                    disabled={isSavingProfile}
                    onClick={onClose}
                    className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface px-4 text-xs font-semibold leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:bg-elevated disabled:opacity-50"
                  >
                    {t.profileModal.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-accent px-5 text-xs font-semibold leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover disabled:opacity-60"
                  >
                    {isSavingProfile
                      ? t.profileModal.saving
                      : t.profileModal.save}
                  </button>
                </div>
              </form>
            ) : null}

            {activeTab === 'security' ? (
              <div
                id="settings-panel-security"
                role="tabpanel"
                aria-labelledby="settings-tab-security"
                className="min-w-0 flex-1 space-y-5 overflow-y-auto p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6"
              >
                {hasPassword ? (
                  <form
                    onSubmit={(event) => void handleChangePassword(event)}
                    className="space-y-4 rounded-2xl border border-line bg-elevated/40 p-4"
                  >
                    <div className="space-y-1">
                      <h3 className="font-display text-sm font-bold text-ink">
                        {t.profileModal.security.changePasswordTitle}
                      </h3>
                      <p className="text-xs leading-relaxed text-ink-secondary">
                        {t.profileModal.security.changePasswordSubtitle}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="security-current-password"
                        className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                      >
                        {t.profileModal.security.currentPasswordLabel}
                      </label>
                      <PasswordInput
                        id="security-current-password"
                        autoComplete="current-password"
                        required
                        disabled={isUpdatingPassword}
                        value={currentPassword}
                        onChange={(value) => {
                          setCurrentPassword(value);
                          setPasswordError(null);
                          setPasswordSuccess(null);
                        }}
                        placeholder={
                          t.profileModal.security.currentPasswordPlaceholder
                        }
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="security-new-password"
                        className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                      >
                        {t.profileModal.security.newPasswordLabel}
                      </label>
                      <PasswordInput
                        id="security-new-password"
                        autoComplete="new-password"
                        required
                        minLength={8}
                        showStrength
                        disabled={isUpdatingPassword}
                        value={newPassword}
                        onChange={(value) => {
                          setNewPassword(value);
                          setPasswordError(null);
                          setPasswordSuccess(null);
                        }}
                        placeholder={
                          t.profileModal.security.newPasswordPlaceholder
                        }
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="security-confirm-password"
                        className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                      >
                        {t.profileModal.security.confirmPasswordLabel}
                      </label>
                      <PasswordInput
                        id="security-confirm-password"
                        autoComplete="new-password"
                        required
                        minLength={8}
                        disabled={isUpdatingPassword}
                        value={confirmPassword}
                        onChange={(value) => {
                          setConfirmPassword(value);
                          setPasswordError(null);
                          setPasswordSuccess(null);
                        }}
                        placeholder={
                          t.profileModal.security.confirmPasswordPlaceholder
                        }
                      />
                    </div>

                    {passwordError ? (
                      <div
                        role="alert"
                        className="rounded-xl border border-status-dropped/35 bg-status-dropped-soft px-3.5 py-2.5 text-xs font-medium text-status-dropped"
                      >
                        {passwordError}
                      </div>
                    ) : null}

                    {passwordSuccess ? (
                      <div
                        role="status"
                        className="rounded-xl border border-status-completed/35 bg-status-completed-soft px-3.5 py-2.5 text-xs font-medium text-status-completed"
                      >
                        {passwordSuccess}
                      </div>
                    ) : null}

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={isUpdatingPassword}
                        className="inline-flex h-10 w-full shrink-0 items-center justify-center rounded-xl bg-accent px-4 text-xs font-semibold leading-none whitespace-nowrap text-accent-ink transition hover:bg-accent-hover disabled:opacity-60 sm:w-auto"
                      >
                        {isUpdatingPassword
                          ? t.profileModal.security.updatingPassword
                          : t.profileModal.security.updatePasswordButton}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-start gap-3.5 rounded-2xl border border-line bg-elevated/45 p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface shadow-xs">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        className="h-4 w-4"
                      >
                        <path
                          fill="#4285F4"
                          d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29a11.996 11.996 0 0 0 0 10.76l3.98-3.09z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                        />
                      </svg>
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h3 className="font-display text-sm font-bold text-ink">
                        {t.profileModal.security.googleManagedTitle}
                      </h3>
                      <p className="text-xs leading-relaxed text-ink-secondary">
                        {t.profileModal.security.googleManagedDescription}
                      </p>
                    </div>
                  </div>
                )}

                <form
                  onSubmit={(event) => void handleDeleteAccount(event)}
                  className="space-y-4 rounded-2xl border border-status-dropped/35 bg-status-dropped-soft/35 p-4"
                >
                  <div className="space-y-1">
                    <h3 className="font-display text-sm font-bold text-status-dropped">
                      {t.profileModal.security.dangerZoneTitle}
                    </h3>
                    <p className="text-xs leading-relaxed text-ink-secondary">
                      {t.profileModal.security.dangerZoneDescription}
                    </p>
                  </div>

                  {hasPassword ? (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="security-delete-password"
                        className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                      >
                        {t.profileModal.security.deletePasswordLabel}
                      </label>
                      <PasswordInput
                        id="security-delete-password"
                        autoComplete="current-password"
                        required
                        disabled={isDeletingAccount}
                        value={deletePassword}
                        onChange={(value) => {
                          setDeletePassword(value);
                          setDeleteError(null);
                        }}
                        placeholder={
                          t.profileModal.security.deletePasswordPlaceholder
                        }
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="security-delete-username"
                        className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                      >
                        {t.profileModal.security.deleteUsernameLabel}
                      </label>
                      <input
                        id="security-delete-username"
                        type="text"
                        required
                        disabled={isDeletingAccount}
                        value={deleteUsernameConfirm}
                        onChange={(event) => {
                          setDeleteUsernameConfirm(event.target.value);
                          setDeleteError(null);
                        }}
                        placeholder={
                          t.profileModal.security.deleteUsernamePlaceholder
                        }
                        className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3.5 font-mono text-xs text-ink placeholder:text-ink-muted transition focus:border-status-dropped focus:outline-none disabled:opacity-60"
                      />
                      <p className="text-[11px] leading-relaxed text-ink-muted">
                        {t.profileModal.security.deleteUsernameHintPrefix}{' '}
                        <span className="font-mono font-semibold text-ink">
                          @{user.username}
                        </span>{' '}
                        {t.profileModal.security.deleteUsernameHintSuffix}
                      </p>
                    </div>
                  )}

                  {deleteError ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-status-dropped/45 bg-surface px-3.5 py-2.5 text-xs font-medium text-status-dropped"
                    >
                      {deleteError}
                    </div>
                  ) : null}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isDeletingAccount}
                      className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-status-dropped/45 bg-status-dropped px-4 py-2 text-center text-xs font-semibold leading-tight text-white transition hover:opacity-90 disabled:opacity-60 sm:w-auto sm:whitespace-nowrap"
                    >
                      {isDeletingAccount
                        ? t.profileModal.security.deletingAccount
                        : t.profileModal.security.deleteAccountButton}
                    </button>
                  </div>
                </form>
              </div>
            ) : null}

            {activeTab === 'data' ? (
              <div
                id="settings-panel-data"
                role="tabpanel"
                aria-labelledby="settings-tab-data"
                className="min-w-0 flex-1 space-y-5 overflow-y-auto p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6"
              >
                <div className="space-y-1.5">
                  <h3 className="font-display text-sm font-bold text-ink">
                    {t.profileModal.dataTab.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    {t.profileModal.dataTab.description}
                  </p>
                </div>

                <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
                  <div className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-line bg-elevated/45 p-4">
                    <div className="space-y-1.5">
                      <span className="inline-flex h-5 items-center rounded-md border border-accent/35 bg-accent-soft px-2 font-mono text-[10px] font-semibold uppercase leading-none tracking-wider text-accent-bright">
                        JSON
                      </span>
                      <h4 className="font-display text-sm font-bold text-ink">
                        {t.profileModal.dataTab.jsonTitle}
                      </h4>
                      <p className="text-xs leading-relaxed text-ink-secondary">
                        {t.profileModal.dataTab.jsonDescription}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={downloadingFormat !== null}
                      onClick={() => void handleExport('json')}
                      className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-accent px-4 text-xs font-semibold leading-none whitespace-nowrap text-accent-ink transition hover:bg-accent-hover disabled:opacity-60"
                    >
                      {downloadingFormat === 'json'
                        ? t.profileModal.dataTab.downloading
                        : t.profileModal.dataTab.exportJsonButton}
                    </button>
                  </div>

                  <div className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-line bg-elevated/45 p-4">
                    <div className="space-y-1.5">
                      <span className="inline-flex h-5 items-center rounded-md border border-status-completed/35 bg-status-completed-soft px-2 font-mono text-[10px] font-semibold uppercase leading-none tracking-wider text-status-completed">
                        CSV · UTF-8
                      </span>
                      <h4 className="font-display text-sm font-bold text-ink">
                        {t.profileModal.dataTab.csvTitle}
                      </h4>
                      <p className="text-xs leading-relaxed text-ink-secondary">
                        {t.profileModal.dataTab.csvDescription}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={downloadingFormat !== null}
                      onClick={() => void handleExport('csv')}
                      className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-line-strong bg-surface px-4 text-xs font-semibold leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:text-accent-bright disabled:opacity-60"
                    >
                      {downloadingFormat === 'csv'
                        ? t.profileModal.dataTab.downloading
                        : t.profileModal.dataTab.exportCsvButton}
                    </button>
                  </div>
                </div>

                {exportError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-status-dropped/35 bg-status-dropped-soft px-3.5 py-2.5 text-xs font-medium text-status-dropped"
                  >
                    {exportError}
                  </div>
                ) : null}

                {exportSuccess ? (
                  <div
                    role="status"
                    className="rounded-xl border border-status-completed/35 bg-status-completed-soft px-3.5 py-2.5 text-xs font-medium text-status-completed"
                  >
                    {exportSuccess}
                  </div>
                ) : null}

                <div className="rounded-xl border border-line bg-elevated/40 px-3.5 py-3 text-[11px] leading-relaxed text-ink-muted">
                  <p>{t.profileModal.dataTab.privacyFootnote}</p>
                  <div className="mt-2 flex items-center gap-3 font-semibold text-ink-secondary">
                    <Link
                      href="/privacy"
                      onClick={onClose}
                      className="underline decoration-line-strong underline-offset-2 transition hover:text-ink"
                    >
                      {t.landing.footer.privacyLink}
                    </Link>
                    <span aria-hidden="true">·</span>
                    <Link
                      href="/terms"
                      onClick={onClose}
                      className="underline decoration-line-strong underline-offset-2 transition hover:text-ink"
                    >
                      {t.landing.footer.termsLink}
                    </Link>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function ProfileSettingsModal({
  isOpen,
  user,
  hasPassword = true,
  onClose,
  onUpdated,
}: ProfileSettingsModalProps) {
  return (
    <AnimatePresence>
      {isOpen ? (
        <ProfileSettingsModalContent
          key={`${user.name}:${user.avatarUrl ?? ''}:${user.bio ?? ''}:${String(hasPassword)}`}
          user={user}
          hasPassword={hasPassword}
          onClose={onClose}
          onUpdated={onUpdated}
        />
      ) : null}
    </AnimatePresence>
  );
}
