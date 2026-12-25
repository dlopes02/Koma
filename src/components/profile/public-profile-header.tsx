'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { PublicUserProfileDTO } from '@/types/media';

interface PublicProfileHeaderProps {
  profile: PublicUserProfileDTO;
  viewerUsername: string | null;
}

function computeInitials(name: string, username: string): string {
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

export function PublicProfileHeader({
  profile,
  viewerUsername,
}: PublicProfileHeaderProps) {
  const [copied, setCopied] = useState(false);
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

  const joinedLabel = new Intl.DateTimeFormat('pt-PT', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(profile.createdAt));

  const isOwnProfile =
    viewerUsername !== null &&
    viewerUsername.toLowerCase() === profile.username.toLowerCase();

  const initials = computeInitials(profile.name, profile.username);

  return (
    <div className="space-y-6">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-base font-semibold tracking-tight text-zinc-50"
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-amber-400/30 bg-amber-400/10 font-mono text-xs font-bold text-amber-300">
                K
              </span>
              <span>Koma</span>
            </Link>
            <span className="hidden rounded-full border border-zinc-800 bg-zinc-900/70 px-2.5 py-0.5 text-[11px] font-medium text-zinc-400 sm:inline-flex">
              Perfil Público
            </span>
          </div>

          <nav className="flex items-center gap-2.5 text-xs font-medium">
            {viewerUsername ? (
              <Link
                href="/library"
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 px-3.5 py-2 text-zinc-950 transition hover:bg-amber-200"
              >
                {isOwnProfile ? 'Editar biblioteca' : 'A minha biblioteca'}
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl px-3 py-2 text-zinc-300 transition hover:bg-zinc-900 hover:text-zinc-100"
                >
                  Entrar
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl bg-zinc-100 px-3.5 py-2 text-zinc-950 transition hover:bg-amber-200"
                >
                  Criar conta
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-zinc-800/80 bg-gradient-to-br from-zinc-900/80 via-zinc-950 to-zinc-900/50 p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-amber-500/5 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-indigo-500/5 blur-3xl" />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4 sm:gap-5">
              {profile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className="h-16 w-16 shrink-0 rounded-2xl border border-zinc-700/80 object-cover sm:h-20 sm:w-20"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/15 via-zinc-900 to-indigo-500/15 font-mono text-xl font-semibold tracking-tight text-amber-200 sm:h-20 sm:w-20 sm:text-2xl">
                  {initials}
                </div>
              )}

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
                    {profile.name}
                  </h1>
                  {isOwnProfile ? (
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                      O teu perfil
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400 sm:text-sm">
                  <span className="font-mono text-zinc-300">
                    @{profile.username}
                  </span>
                  <span className="text-zinc-600">·</span>
                  <span>Membro desde {joinedLabel}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopyProfileLink()}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium transition ${
                  copied
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-zinc-800 bg-zinc-900/80 text-zinc-200 hover:border-zinc-700 hover:bg-zinc-800'
                }`}
              >
                <span>{copied ? '✓ Copiado!' : 'Copiar link'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
