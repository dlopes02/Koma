'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { computeUserInitials } from '@/components/library/profile-settings-modal';
import { useI18n } from '@/components/providers/preferences-provider';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';
import type { PublicUserProfileDTO } from '@/types/media';

interface PublicProfileHeaderProps {
  profile: PublicUserProfileDTO;
  viewerUsername: string | null;
}

export function PublicProfileHeader({
  profile,
  viewerUsername,
}: PublicProfileHeaderProps) {
  const { t, intlLocale } = useI18n();
  const [copied, setCopied] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function handleCopyProfileLink() {
    try {
      const targetUrl = `${window.location.origin}/u/${profile.username}`;
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        setCopied(false);
      }, 2400);
    } catch {
      // Clipboard API unavailable
    }
  }

  const joinedLabel = new Intl.DateTimeFormat(intlLocale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(profile.createdAt));

  const isOwnProfile =
    viewerUsername !== null &&
    viewerUsername.toLowerCase() === profile.username.toLowerCase();

  const initials = computeUserInitials(profile.name, profile.username);

  return (
    <div className="space-y-6">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1920px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-ink"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent font-display text-xs font-extrabold text-accent-ink shadow-xs">
                K
              </span>
              <span>Koma</span>
            </Link>
            <span className="hidden rounded-full border border-line bg-surface px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-secondary sm:inline-flex">
              {t.publicProfile.badge}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeLocaleControls />

            <nav className="flex items-center gap-2 text-xs font-medium">
              {viewerUsername ? (
                <Link
                  href="/library"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-4 font-semibold text-accent-ink shadow-xs transition hover:bg-accent-hover"
                >
                  {isOwnProfile
                    ? t.publicProfile.editOwnLibrary
                    : t.publicProfile.myLibrary}
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="hidden h-9 items-center rounded-xl px-3 text-ink-secondary transition hover:bg-elevated hover:text-ink sm:inline-flex"
                  >
                    {t.publicProfile.signIn}
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex h-9 items-center rounded-xl bg-accent px-4 font-semibold text-accent-ink shadow-xs transition hover:bg-accent-hover"
                  >
                    {t.publicProfile.register}
                  </Link>
                </>
              )}
            </nav>
          </div>
        </div>
      </header>

      <section className="mx-auto w-full max-w-[1920px] px-4 sm:px-6 lg:px-10">
        <div className="relative overflow-hidden rounded-3xl border border-line-strong bg-surface p-6 shadow-md sm:p-8 lg:p-10">
          <div className="bg-koma-glow pointer-events-none absolute inset-0" />
          <div className="bg-koma-grid pointer-events-none absolute inset-0 opacity-75" />

          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-5 sm:gap-6">
              {profile.avatarUrl && failedAvatarUrl !== profile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  onError={() => setFailedAvatarUrl(profile.avatarUrl)}
                  className="h-20 w-20 shrink-0 rounded-2xl border-2 border-accent/40 object-cover shadow-md sm:h-24 sm:w-24"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-2 border-accent/35 bg-accent-soft font-display text-2xl font-extrabold tracking-tight text-accent shadow-md sm:h-24 sm:w-24 sm:text-3xl">
                  {initials}
                </div>
              )}

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="truncate font-display text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
                    {profile.name}
                  </h1>
                  {isOwnProfile ? (
                    <span className="rounded-full border border-status-completed/35 bg-status-completed-soft px-3 py-0.5 text-[11px] font-semibold text-status-completed">
                      {t.publicProfile.yourProfileBadge}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary sm:text-sm">
                  <span className="font-mono font-semibold text-ink">
                    @{profile.username}
                  </span>
                  <span className="text-ink-muted" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    {t.publicProfile.memberSince} {joinedLabel}
                  </span>
                </div>

                {profile.bio && profile.bio.trim().length > 0 ? (
                  <p className="max-w-2xl pt-1 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                    {profile.bio}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopyProfileLink()}
                className={`inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition ${
                  copied
                    ? 'border-status-completed/45 bg-status-completed-soft text-status-completed'
                    : 'border-line-strong bg-canvas/90 text-ink hover:border-accent/50 hover:text-accent'
                }`}
              >
                <span>
                  {copied ? t.publicProfile.copied : t.publicProfile.copyLink}
                </span>
              </button>

              {isOwnProfile ? (
                <Link
                  href="/library"
                  className="inline-flex h-10 items-center rounded-xl bg-accent px-4 text-xs font-semibold text-accent-ink shadow-xs transition hover:bg-accent-hover"
                >
                  {t.publicProfile.editOwnLibrary}
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
