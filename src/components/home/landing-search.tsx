'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LandingMediaDetails } from '@/components/home/landing-media-details';
import { useReloadRotation } from '@/components/home/use-reload-rotation';
import { MEDIA_TYPE_BADGE_STYLES } from '@/components/library/entry-card';
import { useI18n } from '@/components/providers/preferences-provider';
import {
  EmptyStateArt,
  SPRING_MODAL,
} from '@/components/shared/motion-primitives';
import type { MediaType, UnifiedMediaItem } from '@/types/media';

type SearchFilter = 'all' | MediaType;

interface SearchOutcome {
  /** `filter:query` that produced this outcome. */
  key: string;
  items: UnifiedMediaItem[];
  failed: boolean;
}

const SEARCH_DEBOUNCE_MS = 300;
const RECOMMENDATION_SET_SIZE = 6;
const FOCUSABLE_SELECTOR =
  'button:not([disabled]), input:not([disabled]), a[href], iframe';

function SearchIcon({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      className={className}
    >
      <circle cx="9" cy="9" r="5.8" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M13.5 13.5L17 17"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Read-only catalog search for the landing page: it shows information about
 * movies, series and anime, and never touches a user's library.
 */
export function LandingSearch({
  recommendations = [],
  className = '',
}: {
  recommendations?: UnifiedMediaItem[];
  className?: string;
}) {
  const { t } = useI18n();
  const setIndex = useReloadRotation(
    'koma:landing-search-set',
    Math.ceil(recommendations.length / RECOMMENDATION_SET_SIZE),
  );
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [outcome, setOutcome] = useState<SearchOutcome | null>(null);
  const [selected, setSelected] = useState<UnifiedMediaItem | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const trimmed = query.trim();
  const requestKey = trimmed.length >= 2 ? `${filter}:${trimmed}` : null;
  const current = outcome && outcome.key === requestKey ? outcome : null;
  const isSearching = requestKey !== null && current === null;

  // A new set of six on each page load, following the active format filter.
  const candidates =
    filter === 'all'
      ? recommendations
      : recommendations.filter((item) => item.type === filter);
  const recommended = Array.from(
    { length: Math.min(RECOMMENDATION_SET_SIZE, candidates.length) },
    (_, offset) =>
      candidates[
        (setIndex * RECOMMENDATION_SET_SIZE + offset) % candidates.length
      ],
  );

  const filterOptions: { value: SearchFilter; label: string }[] = [
    { value: 'all', label: t.common.formats.allShort },
    { value: 'movie', label: t.common.formats.movies },
    { value: 'tv', label: t.common.formats.tvPlural },
    { value: 'anime', label: t.common.formats.anime },
  ];

  const close = useCallback(() => {
    setIsOpen(false);
    setSelected(null);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsOpen(true);
      }
    };

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || selected) {
      return;
    }

    const focusTimer = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(focusTimer);
  }, [isOpen, selected]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (selected) {
          setSelected(null);
        } else {
          close();
        }
        return;
      }

      if (event.key !== 'Tab' || !panelRef.current) {
        return;
      }

      // Keep keyboard focus inside the dialog, skipping the hidden view.
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((element) => element.offsetParent !== null);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) {
        return;
      }

      const active = document.activeElement;
      const isOutside = !panelRef.current.contains(active);

      if (event.shiftKey && (active === first || isOutside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || isOutside)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [close, isOpen, selected]);

  useEffect(() => {
    if (!isOpen || requestKey === null || outcome?.key === requestKey) {
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          q: trimmed,
          type: filter,
          limit: '18',
        });
        const response = await fetch(`/api/search?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Search failed with HTTP ${response.status}.`);
        }

        const data = (await response.json()) as { items: UnifiedMediaItem[] };
        setOutcome({ key: requestKey, items: data.items, failed: false });
      } catch {
        if (!controller.signal.aborted) {
          setOutcome({ key: requestKey, items: [], failed: true });
        }
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [filter, isOpen, outcome?.key, requestKey, trimmed]);

  // `fill` is the 3x2 recommendations layout: from `sm` up the posters stretch
  // to use the whole height of the dialog.
  const renderGrid = (items: UnifiedMediaItem[], fill = false) => (
    <ul
      className={`grid grid-cols-3 gap-3 ${
        fill
          ? 'sm:flex-1 sm:grid-rows-[repeat(2,minmax(14rem,1fr))]'
          : 'sm:grid-cols-4'
      }`}
    >
      {items.map((item) => (
        <li
          key={`${item.source}:${item.type}:${item.externalId}`}
          className={fill ? 'min-w-0 sm:min-h-0' : 'min-w-0'}
        >
          <button
            type="button"
            onClick={() => setSelected(item)}
            className={`group flex w-full min-w-0 flex-col gap-1.5 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright ${fill ? 'sm:h-full' : ''}`}
          >
            <span
              className={`relative block aspect-[2/3] w-full overflow-hidden rounded-xl border border-line bg-elevated transition group-hover:border-accent-bright/70 ${fill ? 'sm:aspect-auto sm:min-h-0 sm:flex-1' : ''}`}
            >
              {item.posterUrl ? (
                <Image
                  src={item.posterUrl}
                  alt=""
                  fill
                  sizes={
                    fill
                      ? '(min-width: 640px) 260px, 30vw'
                      : '(min-width: 640px) 160px, 30vw'
                  }
                  className="object-cover transition duration-300 group-hover:scale-105"
                />
              ) : (
                <span className="flex h-full items-center justify-center px-2 text-center text-[10px] font-semibold uppercase text-ink-muted">
                  {t.library.search.noPoster}
                </span>
              )}
            </span>
            <span
              className={`line-clamp-2 break-words text-xs font-semibold leading-snug text-ink ${fill ? 'sm:line-clamp-1' : ''}`}
            >
              {item.title}
            </span>
            <span className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex h-4 items-center rounded border px-1 text-[9px] font-semibold ${MEDIA_TYPE_BADGE_STYLES[item.type]}`}
              >
                {t.common.formats[item.type]}
              </span>
              {item.releaseYear ? (
                <span className="font-mono text-[10px] tabular-nums text-ink-muted">
                  {item.releaseYear}
                </span>
              ) : null}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <div className={className}>
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsOpen(true)}
          aria-haspopup="dialog"
          className="group flex h-10 w-full min-w-0 items-center gap-2.5 rounded-full border border-line-strong bg-surface px-3.5 text-left text-xs text-ink-secondary shadow-xs transition hover:border-accent-bright/70 hover:bg-elevated/60 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 sm:text-sm"
        >
          <SearchIcon className="h-4 w-4 shrink-0 transition group-hover:text-accent-bright" />
          <span className="min-w-0 flex-1 truncate">
            {t.landing.search.triggerPlaceholder}
          </span>
          <kbd
            aria-hidden="true"
            className="hidden h-6 shrink-0 items-center rounded-full border border-line-strong bg-elevated px-2 font-mono text-[10px] font-semibold lg:inline-flex"
          >
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Portalled: the header's backdrop filter would trap a fixed overlay. */}
      {typeof document !== 'undefined'
        ? createPortal(
            <AnimatePresence>
              {isOpen ? (
                <motion.div
                  key="landing-search"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  onMouseDown={(event) => {
                    if (event.target === event.currentTarget) {
                      close();
                    }
                  }}
                  className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-md sm:items-center sm:p-4"
                >
                  <motion.div
                    ref={panelRef}
                    role="dialog"
                    aria-modal="true"
                    aria-label={t.landing.search.dialogAria}
                    initial={{ opacity: 0, y: 20, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 14, scale: 0.98 }}
                    transition={SPRING_MODAL}
                    // Narrower while searching, so 3x2 posters keep their shape.
                    className={`velvet-surface flex h-[92dvh] w-full min-w-0 max-w-4xl flex-col overflow-hidden rounded-t-3xl border-line-strong text-ink shadow-2xl sm:h-[calc(100dvh-3rem)] sm:rounded-3xl ${
                      selected ? '' : 'sm:max-w-[clamp(32rem,68vh,48rem)]'
                    }`}
                  >
                    {selected ? (
                      <LandingMediaDetails
                        item={selected}
                        onBack={() => setSelected(null)}
                        onClose={close}
                      />
                    ) : null}

                    {/* Kept mounted so results and scroll survive "back". */}
                    <div
                      className={
                        selected ? 'hidden' : 'flex min-h-0 flex-1 flex-col'
                      }
                    >
                      <div className="border-b border-line bg-elevated/45 px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="relative min-w-0 flex-1">
                            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-accent-bright" />
                            <input
                              ref={inputRef}
                              type="text"
                              inputMode="search"
                              enterKeyHint="search"
                              maxLength={100}
                              value={query}
                              onChange={(event) => setQuery(event.target.value)}
                              placeholder={t.landing.search.triggerPlaceholder}
                              aria-label={t.landing.search.dialogAria}
                              className="h-12 w-full min-w-0 rounded-2xl border border-line-strong bg-canvas pl-10 pr-3 text-sm font-medium text-ink placeholder:text-ink-muted transition focus:border-accent-bright focus:outline-none sm:text-base"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={close}
                            aria-label={t.library.search.closeSearch}
                            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line-strong bg-surface text-lg text-ink transition hover:border-accent-bright/70 hover:bg-elevated"
                          >
                            <span aria-hidden="true">×</span>
                          </button>
                        </div>

                        <div
                          role="group"
                          aria-label={t.library.search.typeGroupAria}
                          className="no-scrollbar mt-3 flex h-9 w-full max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-line bg-canvas p-1 sm:w-fit"
                        >
                          {filterOptions.map((option) => (
                            <button
                              key={option.value}
                              type="button"
                              aria-pressed={filter === option.value}
                              onClick={() => setFilter(option.value)}
                              className={`inline-flex h-full flex-1 shrink-0 items-center justify-center rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition sm:flex-none ${
                                filter === option.value
                                  ? 'bg-accent text-accent-ink'
                                  : 'text-ink-secondary hover:text-ink'
                              }`}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div
                        aria-live="polite"
                        className="min-h-0 flex-1 overflow-y-auto p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-5"
                      >
                        {current?.failed ? (
                          <div
                            role="alert"
                            className="rounded-2xl border border-status-dropped/35 bg-status-dropped-soft px-4 py-3 text-xs font-medium text-status-dropped"
                          >
                            <p>{t.library.search.searchFailed}</p>
                            <button
                              type="button"
                              onClick={() => setOutcome(null)}
                              className="mt-2 font-semibold underline underline-offset-2"
                            >
                              {t.landing.search.retry}
                            </button>
                          </div>
                        ) : isSearching ? (
                          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                            {Array.from({ length: 12 }).map((_, index) => (
                              <div
                                key={index}
                                className="velvet-shimmer aspect-[2/3] rounded-xl"
                              />
                            ))}
                          </div>
                        ) : current && current.items.length > 0 ? (
                          renderGrid(current.items)
                        ) : !current && recommended.length > 0 ? (
                          <div className="flex min-w-0 flex-col sm:h-full">
                            <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-ink">
                              <span
                                aria-hidden="true"
                                className="h-4 w-1 rounded-full bg-accent"
                              />
                              {t.library.search.recommendationsTitle}
                            </h3>
                            {renderGrid(recommended, true)}
                            <p className="mt-4 border-t border-line pt-3 text-center text-[11px] leading-relaxed text-ink-muted">
                              {t.landing.search.hint}
                            </p>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center py-10 text-center">
                            <EmptyStateArt
                              variant="frame"
                              className="h-20 w-20"
                            />
                            <p className="mt-3 max-w-md break-words text-xs leading-relaxed text-ink-secondary">
                              {current
                                ? `${t.library.search.noResultsPrefix} “${trimmed}”${t.library.search.noResultsSuffix}`
                                : t.landing.search.hint}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}
