'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { computeUserInitials } from '@/components/library/profile-settings-modal';
import { useI18n } from '@/components/providers/preferences-provider';
import { authClient } from '@/lib/auth-client';

export interface AccountMenuUser {
  name: string;
  username: string;
  avatarUrl?: string | null;
}

interface AccountMenuProps {
  user: AccountMenuUser;
  currentRoute?: 'home' | 'library' | 'profile';
  onOpenSettings?: () => void;
  onSignOut?: () => Promise<boolean | void> | boolean | void;
}

export function AccountMenu({
  user,
  currentRoute,
  onOpenSettings,
  onSignOut,
}: AccountMenuProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const initials = computeUserInitials(user.name, user.username);
  const hasAvatarImage =
    Boolean(user.avatarUrl) && failedAvatarUrl !== user.avatarUrl;

  async function handleCopyProfileLink() {
    try {
      const publicUrl = `${window.location.origin}/u/${user.username}`;
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 2200);
    } catch {
      // Clipboard API unavailable
    }
  }

  async function handleSignOutClick() {
    if (isSigningOut) {
      return;
    }
    setIsSigningOut(true);
    try {
      if (onSignOut) {
        const result = await onSignOut();
        if (result !== false) {
          setIsOpen(false);
        }
      } else {
        await authClient.signOut();
        setIsOpen(false);
        router.push('/login');
        router.refresh();
      }
    } catch {
      // Leave menu open so the user can retry if sign out failed
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={t.common.accountMenu.triggerAria}
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex h-9 shrink-0 items-center gap-2 rounded-xl border border-line-strong bg-surface pl-1.5 pr-2.5 text-xs font-semibold text-ink shadow-xs transition hover:border-accent-bright/70 hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
      >
        {hasAvatarImage && user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.avatarUrl}
            alt={user.name}
            referrerPolicy="no-referrer"
            onError={() => setFailedAvatarUrl(user.avatarUrl ?? null)}
            className="h-6 w-6 shrink-0 rounded-lg border border-line object-cover"
          />
        ) : (
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-accent/35 bg-accent-soft font-display text-[10px] font-bold text-accent-bright">
            {initials}
          </span>
        )}

        <span className="hidden max-w-[120px] truncate font-mono sm:inline">
          @{user.username}
        </span>

        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          className={`h-3.5 w-3.5 shrink-0 text-ink-secondary transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-ink' : ''
          }`}
        >
          <path
            d="M4.25 6.25L8 10l3.75-3.75"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <AnimatePresence>
        {isOpen ? (
          <motion.div
            role="menu"
            aria-label={t.common.accountMenu.menuAria}
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="velvet-surface absolute right-0 z-50 mt-2 w-60 origin-top-right rounded-2xl border-line-strong p-1.5 text-ink shadow-2xl"
          >
            {/* Account Header */}
            <div className="mb-1 border-b border-line px-3 py-2.5">
              <p className="truncate font-display text-xs font-bold text-ink">
                {user.name}
              </p>
              <p className="mt-0.5 truncate font-mono text-[11px] text-ink-muted">
                @{user.username}
              </p>
            </div>

            {/* Navigation & Account Actions */}
            <div className="space-y-0.5">
              <Link
                href="/library"
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  currentRoute === 'library'
                    ? 'border-accent/40 bg-accent-soft text-accent-bright'
                    : 'border-transparent text-ink hover:border-line hover:bg-elevated'
                }`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 18 18"
                  fill="none"
                  className="h-4 w-4 shrink-0"
                >
                  <rect
                    x="2.5"
                    y="2.5"
                    width="5.25"
                    height="5.25"
                    rx="1.25"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <rect
                    x="10.25"
                    y="2.5"
                    width="5.25"
                    height="5.25"
                    rx="1.25"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <rect
                    x="2.5"
                    y="10.25"
                    width="5.25"
                    height="5.25"
                    rx="1.25"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <rect
                    x="10.25"
                    y="10.25"
                    width="5.25"
                    height="5.25"
                    rx="1.25"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </svg>
                <span className="truncate">
                  {t.common.accountMenu.myLibrary}
                </span>
              </Link>

              <Link
                href={`/u/${user.username}`}
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  currentRoute === 'profile'
                    ? 'border-accent/40 bg-accent-soft text-accent-bright'
                    : 'border-transparent text-ink hover:border-line hover:bg-elevated'
                }`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 18 18"
                  fill="none"
                  className="h-4 w-4 shrink-0"
                >
                  <circle
                    cx="9"
                    cy="6.25"
                    r="2.75"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M3.75 15c1-2.3 2.9-3.4 5.25-3.4s4.25 1.1 5.25 3.4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="truncate">
                  {t.common.accountMenu.publicProfile}
                </span>
              </Link>

              <button
                type="button"
                role="menuitem"
                onClick={() => void handleCopyProfileLink()}
                className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                  copied
                    ? 'border-status-completed/45 bg-status-completed-soft text-status-completed'
                    : 'border-transparent text-ink hover:border-line hover:bg-elevated'
                }`}
              >
                {copied ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 18 18"
                    fill="none"
                    className="h-4 w-4 shrink-0"
                  >
                    <path
                      d="M4 9.5l3.2 3.2L14 5.8"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 18 18"
                    fill="none"
                    className="h-4 w-4 shrink-0"
                  >
                    <rect
                      x="6.25"
                      y="6.25"
                      width="8.5"
                      height="8.5"
                      rx="1.75"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M11.75 6.25V4.5A1.75 1.75 0 0 0 10 2.75H4.5A1.75 1.75 0 0 0 2.75 4.5V10A1.75 1.75 0 0 0 4.5 11.75h1.75"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                  </svg>
                )}
                <span className="truncate">
                  {copied
                    ? t.common.accountMenu.copied
                    : t.common.accountMenu.copyProfileLink}
                </span>
              </button>

              {onOpenSettings ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenSettings();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-transparent px-3 py-2 text-left text-xs font-semibold text-ink transition hover:border-line hover:bg-elevated"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 18 18"
                    fill="none"
                    className="h-4 w-4 shrink-0"
                  >
                    <circle
                      cx="9"
                      cy="9"
                      r="2.4"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M9 2.75v1.45M9 13.8v1.45M15.25 9h-1.45M4.2 9H2.75M13.4 4.6l-1 1M5.6 12.4l-1 1M13.4 13.4l-1-1M5.6 5.6l-1-1"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="truncate">
                    {t.common.accountMenu.accountSettings}
                  </span>
                </button>
              ) : (
                <Link
                  href="/library?settings=1"
                  role="menuitem"
                  onClick={() => setIsOpen(false)}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-transparent px-3 py-2 text-xs font-semibold text-ink transition hover:border-line hover:bg-elevated"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 18 18"
                    fill="none"
                    className="h-4 w-4 shrink-0"
                  >
                    <circle
                      cx="9"
                      cy="9"
                      r="2.4"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M9 2.75v1.45M9 13.8v1.45M15.25 9h-1.45M4.2 9H2.75M13.4 4.6l-1 1M5.6 12.4l-1 1M13.4 13.4l-1-1M5.6 5.6l-1-1"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="truncate">
                    {t.common.accountMenu.accountSettings}
                  </span>
                </Link>
              )}
            </div>

            {/* Distinct Sign Out Section */}
            <div className="mt-1.5 border-t border-line pt-1.5">
              <button
                type="button"
                role="menuitem"
                disabled={isSigningOut}
                onClick={() => void handleSignOutClick()}
                className="flex w-full items-center gap-2.5 rounded-xl border border-status-dropped/35 bg-status-dropped-soft/60 px-3 py-2 text-xs font-semibold text-status-dropped transition hover:border-status-dropped/70 hover:bg-status-dropped hover:text-white disabled:opacity-60"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-4 w-4 shrink-0"
                >
                  <path
                    d="M8 4H5.2A1.2 1.2 0 0 0 4 5.2v9.6A1.2 1.2 0 0 0 5.2 16H8M13 13.5L16.5 10 13 6.5M16 10H8"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="truncate">
                  {isSigningOut
                    ? t.common.accountMenu.signingOut
                    : t.common.accountMenu.signOut}
                </span>
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
