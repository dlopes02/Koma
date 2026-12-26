'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { computeUserInitials } from '@/components/library/profile-settings-modal';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';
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
    <div className="min-w-0 space-y-6">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1920px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Koma"
              className="group inline-flex h-9 shrink-0 items-center"
            >
              <span className="inline-flex sm:hidden">
                <KomaLogo variant="full" size="sm" />
              </span>
              <span className="hidden sm:inline-flex">
                <KomaLogo variant="full" size="md" />
              </span>
            </Link>
            <span className="hidden h-6 items-center rounded-full border border-line bg-surface px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-secondary sm:inline-flex">
              {t.publicProfile.badge}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeLocaleControls compact />

            <nav className="flex shrink-0 items-center gap-1.5 text-[11px] font-semibold sm:gap-2 sm:text-xs">
              {viewerUsername ? (
                <Link
                  href="/library"
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-accent px-2.5 leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover sm:px-4"
                >
                  <span className="sm:hidden">
                    {t.library.mobileNav.library}
                  </span>
                  <span className="hidden sm:inline">
                    {isOwnProfile
                      ? t.publicProfile.editOwnLibrary
                      : t.publicProfile.myLibrary}
                  </span>
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="hidden h-9 shrink-0 items-center justify-center rounded-xl px-3 leading-none whitespace-nowrap text-ink-secondary transition hover:bg-elevated hover:text-ink sm:inline-flex"
                  >
                    {t.publicProfile.signIn}
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-accent px-2.5 leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover sm:px-4"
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
        <div className="relative overflow-hidden rounded-3xl border border-line-strong bg-gradient-to-br from-[#912F40]/12 via-surface to-surface p-4 shadow-md dark:from-[#702632]/35 dark:via-[#101014] dark:to-[#080705] sm:p-8 lg:p-10">
          <div className="bg-koma-grid pointer-events-none absolute inset-0 opacity-60" />

          <div className="relative flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <div className="flex min-w-0 items-center gap-3.5 sm:gap-6">
              {profile.avatarUrl && failedAvatarUrl !== profile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedAvatarUrl(profile.avatarUrl)}
                  className="h-16 w-16 shrink-0 rounded-2xl border-2 border-accent/50 object-cover shadow-lg sm:h-24 sm:w-24"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-accent/45 bg-accent-soft font-display text-xl font-extrabold tracking-tight text-accent-bright shadow-lg sm:h-24 sm:w-24 sm:text-3xl">
                  {initials}
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-2.5">
                  <h1 className="min-w-0 break-words font-display text-2xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
                    {profile.name}
                  </h1>
                  {isOwnProfile ? (
                    <span className="inline-flex h-6 shrink-0 items-center rounded-full border border-status-completed/40 bg-status-completed-soft px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap text-status-completed">
                      {t.publicProfile.yourProfileBadge}
                    </span>
                  ) : null}
                </div>

                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-secondary sm:gap-x-2.5 sm:text-sm">
                  <span className="break-all font-mono font-semibold text-ink">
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
                  <p className="max-w-2xl break-words pt-1 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                    {profile.bio}
                  </p>
                ) : null}
              </div>
            </div>

            <div
              className={`shrink-0 gap-2 sm:gap-2.5 ${
                isOwnProfile
                  ? 'grid grid-cols-[repeat(2,minmax(0,1fr))] sm:flex sm:items-center'
                  : 'flex items-center'
              }`}
            >
              <button
                type="button"
                onClick={() => void handleCopyProfileLink()}
                className={`inline-flex h-10 min-w-0 shrink-0 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold leading-none whitespace-nowrap transition sm:px-4 ${
                  copied
                    ? 'border-status-completed/45 bg-status-completed-soft text-status-completed'
                    : 'border-line-strong bg-surface/90 text-ink hover:border-accent-bright/60 hover:text-accent-bright'
                } ${!isOwnProfile ? 'w-full sm:w-auto' : ''}`}
              >
                <span className="truncate">
                  {copied ? t.publicProfile.copied : t.publicProfile.copyLink}
                </span>
              </button>

              {isOwnProfile ? (
                <Link
                  href="/library"
                  className="inline-flex h-10 min-w-0 shrink-0 items-center justify-center rounded-xl bg-accent px-3 text-xs font-semibold leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover sm:px-4"
                >
                  <span className="truncate">
                    {t.publicProfile.editOwnLibrary}
                  </span>
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
