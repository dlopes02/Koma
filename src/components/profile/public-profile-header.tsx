'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { computeUserInitials } from '@/components/library/profile-settings-modal';
import { useI18n } from '@/components/providers/preferences-provider';
import {
  AccountMenu,
  type AccountMenuUser,
} from '@/components/shared/account-menu';
import { KomaLogo } from '@/components/shared/koma-logo';
import { CinemaReveal } from '@/components/shared/motion-primitives';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';
import type { PublicUserProfileDTO } from '@/types/media';

interface PublicProfileHeaderProps {
  profile: PublicUserProfileDTO;
  viewerUser: AccountMenuUser | null;
  featuredPosterUrl?: string | null;
}

export function PublicProfileHeader({
  profile,
  viewerUser,
  featuredPosterUrl = null,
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
    viewerUser !== null &&
    viewerUser.username.toLowerCase() === profile.username.toLowerCase();

  const initials = computeUserInitials(profile.name, profile.username);

  return (
    <div className="min-w-0 space-y-6">
      <header className="velvet-glass sticky top-0 z-30 border-b border-line">
        <div className="mx-auto flex h-16 w-full max-w-[1920px] items-center justify-between gap-1 px-2.5 sm:gap-3 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Koma"
              className="group inline-flex h-9 shrink-0 items-center"
            >
              {viewerUser ? (
                <>
                  <span className="inline-flex sm:hidden">
                    <KomaLogo variant="full" size="sm" />
                  </span>
                  <span className="hidden sm:inline-flex">
                    <KomaLogo variant="full" size="md" />
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex min-[400px]:hidden">
                    <KomaLogo variant="mark" size="sm" />
                  </span>
                  <span className="hidden min-[400px]:inline-flex sm:hidden">
                    <KomaLogo variant="full" size="sm" />
                  </span>
                  <span className="hidden sm:inline-flex">
                    <KomaLogo variant="full" size="md" />
                  </span>
                </>
              )}
            </Link>
            <span className="hidden h-6 items-center rounded-full border border-line bg-surface px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-secondary md:inline-flex">
              {t.publicProfile.badge}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <ThemeLocaleControls compact />

            <nav className="flex shrink-0 items-center gap-1 text-[11px] font-semibold sm:gap-2 sm:text-xs">
              {viewerUser ? (
                <>
                  <Link
                    href="/library"
                    className="hidden h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover sm:inline-flex"
                  >
                    {isOwnProfile
                      ? t.publicProfile.editOwnLibrary
                      : t.publicProfile.myLibrary}
                  </Link>
                  <AccountMenu user={viewerUser} currentRoute="profile" />
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface px-2 text-[11px] font-semibold leading-none whitespace-nowrap text-ink shadow-xs transition hover:border-accent-bright/70 hover:bg-elevated sm:px-3 sm:text-xs"
                  >
                    {t.publicProfile.signIn}
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-accent px-2 leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover sm:px-4"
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
        <CinemaReveal immediate y={12} duration={0.45}>
          <div className="velvet-surface relative overflow-hidden rounded-3xl border-line-strong p-5 sm:p-8 lg:p-10 dark:border-line-strong">
            {/* Dynamic Cinematographic Backdrop from Highlight #1 */}
            {featuredPosterUrl ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
              >
                <Image
                  src={featuredPosterUrl}
                  alt=""
                  fill
                  priority
                  sizes="100vw"
                  className="scale-125 object-cover opacity-35 blur-3xl dark:opacity-35"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/80 to-surface/45 dark:from-[#080705] dark:via-[#080705]/70 dark:to-[#080705]/30" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,transparent_25%,var(--bg-surface)_95%)] dark:bg-[radial-gradient(ellipse_at_top_right,transparent_25%,#080705_95%)]" />
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="bg-koma-glow pointer-events-none absolute inset-0 opacity-90"
              />
            )}

            <div className="bg-koma-grid pointer-events-none absolute inset-0 opacity-40" />

            <div className="relative flex min-w-0 flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
                {/* Editorial Framed Avatar */}
                <div className="relative w-fit shrink-0 rounded-[22px] bg-gradient-to-br from-accent-bright/60 via-gold/40 to-line-strong p-[2px] shadow-xl">
                  {profile.avatarUrl && failedAvatarUrl !== profile.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.avatarUrl}
                      alt={profile.name}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedAvatarUrl(profile.avatarUrl)}
                      className="h-20 w-20 rounded-[20px] bg-surface object-cover sm:h-24 sm:w-24"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-[20px] bg-surface font-display text-2xl font-extrabold tracking-tight text-accent-bright sm:h-24 sm:w-24 sm:text-3xl">
                      {initials}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-2.5">
                    <span className="inline-flex h-5 shrink-0 items-center rounded-full border border-accent/35 bg-accent-soft px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-accent-bright">
                      {t.publicProfile.badge}
                    </span>
                    {isOwnProfile ? (
                      <span className="inline-flex h-5 shrink-0 items-center rounded-full border border-status-completed/40 bg-status-completed-soft px-2.5 text-[10px] font-semibold leading-none whitespace-nowrap text-status-completed">
                        {t.publicProfile.yourProfileBadge}
                      </span>
                    ) : null}
                  </div>

                  <h1 className="min-w-0 break-words font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
                    {profile.name}
                  </h1>

                  <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-secondary sm:text-sm">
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
                    <p className="max-w-2xl whitespace-pre-line break-words pt-1 text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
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
                  className={`inline-flex h-10 min-w-0 shrink-0 items-center justify-center gap-2 rounded-xl border px-4 text-xs font-semibold leading-none whitespace-nowrap backdrop-blur-md transition ${
                    copied
                      ? 'border-status-completed/55 bg-status-completed-soft text-status-completed'
                      : 'border-line-strong bg-surface text-ink shadow-xs hover:border-accent-bright/70 hover:bg-elevated hover:text-accent-bright dark:bg-surface/90'
                  } ${!isOwnProfile ? 'w-full sm:w-auto' : ''}`}
                >
                  {copied ? (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      fill="none"
                      className="h-3.5 w-3.5 shrink-0"
                    >
                      <path
                        d="M3.5 8.5l3 3 6-6.5"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      fill="none"
                      className="h-3.5 w-3.5 shrink-0"
                    >
                      <rect
                        x="5.5"
                        y="5.5"
                        width="7.5"
                        height="7.5"
                        rx="1.5"
                        stroke="currentColor"
                        strokeWidth="1.4"
                      />
                      <path
                        d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"
                        stroke="currentColor"
                        strokeWidth="1.4"
                      />
                    </svg>
                  )}
                  <span className="truncate">
                    {copied ? t.publicProfile.copied : t.publicProfile.copyLink}
                  </span>
                </button>

                {isOwnProfile ? (
                  <Link
                    href="/library"
                    className="inline-flex h-10 min-w-0 shrink-0 items-center justify-center rounded-xl bg-accent px-4 text-xs font-semibold leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover"
                  >
                    <span className="truncate">
                      {t.publicProfile.editOwnLibrary}
                    </span>
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </CinemaReveal>
      </section>
    </div>
  );
}
