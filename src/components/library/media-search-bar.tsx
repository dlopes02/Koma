'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MEDIA_TYPE_BADGE_STYLES } from '@/components/library/entry-card';
import { useI18n } from '@/components/providers/preferences-provider';
import {
  EmptyStateArt,
  SPRING_MODAL,
  SlidingTabPill,
} from '@/components/shared/motion-primitives';
import type { MediaType, UnifiedMediaItem } from '@/types/media';

type SearchFilterType = 'all' | MediaType;

interface UnifiedSearchPayload {
  query: string;
  items: UnifiedMediaItem[];
  meta: {
    total: number;
    sources: {
      tmdb: 'ok' | 'error' | 'skipped';
      anilist: 'ok' | 'error' | 'skipped';
    };
  };
}

interface SpotlightSearchTriggerProps {
  onClick: () => void;
  className?: string;
}

interface MediaSearchBarProps {
  existingMediaKeys: Set<string>;
  addingKeys: Set<string>;
  onAddMedia: (item: UnifiedMediaItem) => Promise<void>;
  recommendations?: UnifiedMediaItem[];
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
}

const QUICK_SUGGESTIONS = ['Dune', 'Severance', 'Frieren'] as const;
const RECOMMENDATIONS_BATCH_SIZE = 6;

export function buildMediaKey(
  source: string,
  externalId: string,
  type: string,
): string {
  return `${source}:${externalId}:${type}`;
}

export function SpotlightSearchTrigger({
  onClick,
  className = '',
}: SpotlightSearchTriggerProps) {
  const { t } = useI18n();

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t.library.search.inputAria}
      className={`group flex h-11 w-full min-w-0 items-center justify-between gap-2.5 rounded-full border border-line-strong bg-surface pl-4 pr-2 text-left text-sm text-ink-secondary shadow-xs transition hover:border-accent-bright/70 hover:bg-elevated/60 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${className}`}
    >
      <span className="flex min-w-0 flex-1 items-center gap-2.5">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          className="h-4 w-4 shrink-0 text-ink-secondary transition group-hover:text-accent-bright"
        >
          <circle
            cx="9"
            cy="9"
            r="5.8"
            stroke="currentColor"
            strokeWidth="1.7"
          />
          <path
            d="M13.5 13.5L17 17"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
        <span className="min-w-0 truncate text-xs sm:text-sm">
          {t.library.search.triggerPlaceholder}
        </span>
      </span>

      <span className="flex shrink-0 items-center gap-1.5">
        <span className="inline-flex h-7 shrink-0 items-center justify-center rounded-full bg-accent px-3 text-xs font-semibold leading-none whitespace-nowrap text-accent-ink shadow-xs transition group-hover:bg-accent-hover">
          {t.library.search.addActionShort}
        </span>
        <kbd
          title={t.library.search.shortcutHint}
          aria-hidden="true"
          className="hidden h-7 shrink-0 items-center gap-1 rounded-full border border-line-strong bg-elevated px-2.5 font-mono text-[10px] font-semibold text-ink-secondary transition group-hover:border-accent-bright/60 group-hover:text-ink sm:inline-flex"
        >
          ⌘K
        </kbd>
      </span>
    </button>
  );
}

export function MediaSearchBar({
  existingMediaKeys,
  addingKeys,
  onAddMedia,
  recommendations = [],
  isOpen,
  onOpenChange,
  hideTrigger = false,
}: MediaSearchBarProps) {
  const { t } = useI18n();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isOpen !== undefined ? isOpen : internalOpen;

  const setOpen = (nextOpen: boolean) => {
    if (onOpenChange) {
      onOpenChange(nextOpen);
    } else {
      setInternalOpen(nextOpen);
    }
  };

  const inputRef = useRef<HTMLInputElement | null>(null);
  const wasOpenRef = useRef(false);
  const hasOpenedOnceRef = useRef(false);
  const pendingCycleAdvanceRef = useRef(false);
  const queryRef = useRef('');

  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState<SearchFilterType>('all');
  const [results, setResults] = useState<UnifiedMediaItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [openCycle, setOpenCycle] = useState(0);
  const [sessionAddedKeys, setSessionAddedKeys] = useState<Set<string>>(
    () => new Set(),
  );

  const searchTypeOptions: { value: SearchFilterType; label: string }[] = [
    { value: 'all', label: t.common.formats.allShort },
    { value: 'movie', label: t.common.formats.movies },
    { value: 'tv', label: t.common.formats.tvPlural },
    { value: 'anime', label: t.common.formats.anime },
  ];

  const typeLabels: Record<MediaType, string> = {
    movie: t.common.formats.movie,
    tv: t.common.formats.tv,
    anime: t.common.formats.anime,
  };

  function handleQueryChange(nextValue: string) {
    queryRef.current = nextValue;
    setQuery(nextValue);
    if (nextValue.trim().length < 2) {
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
      setHasSearched(false);
    }
  }

  function handleRefreshRecommendations() {
    setOpenCycle((prev) => prev + 1);
    setSessionAddedKeys(new Set());
  }

  function handleAddFromCard(
    item: UnifiedMediaItem,
    mediaKey: string,
    keepInRecommendationsBatch: boolean,
  ) {
    if (keepInRecommendationsBatch) {
      setSessionAddedKeys((prev) => {
        if (prev.has(mediaKey)) {
          return prev;
        }
        const next = new Set(prev);
        next.add(mediaKey);
        return next;
      });
    }
    void onAddMedia(item);
  }

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      pendingCycleAdvanceRef.current = false;
      return;
    }

    if (!wasOpenRef.current) {
      wasOpenRef.current = true;
      if (!hasOpenedOnceRef.current) {
        hasOpenedOnceRef.current = true;
      } else if (queryRef.current.trim().length < 2) {
        pendingCycleAdvanceRef.current = true;
      }
    }

    if (!pendingCycleAdvanceRef.current) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      if (!pendingCycleAdvanceRef.current) {
        return;
      }
      pendingCycleAdvanceRef.current = false;
      setOpenCycle((prev) => prev + 1);
      setSessionAddedKeys(new Set());
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [open]);

  const { visibleRecommendations, canRefreshRecommendations } = useMemo(() => {
    const filtered =
      searchType === 'all'
        ? recommendations
        : recommendations.filter((item) => item.type === searchType);

    if (filtered.length === 0) {
      return {
        visibleRecommendations: [] as UnifiedMediaItem[],
        canRefreshRecommendations: false,
      };
    }

    const unsaved: UnifiedMediaItem[] = [];
    const saved: UnifiedMediaItem[] = [];

    for (const item of filtered) {
      const key = buildMediaKey(item.source, item.externalId, item.type);
      if (!existingMediaKeys.has(key) || sessionAddedKeys.has(key)) {
        unsaved.push(item);
      } else {
        saved.push(item);
      }
    }

    const prioritized = [...unsaved, ...saved];
    const batchCount = Math.min(RECOMMENDATIONS_BATCH_SIZE, prioritized.length);
    const startIndex =
      (openCycle * RECOMMENDATIONS_BATCH_SIZE) % prioritized.length;

    const batch: UnifiedMediaItem[] = [];
    const seen = new Set<string>();

    for (
      let offset = 0;
      offset < prioritized.length && batch.length < batchCount;
      offset += 1
    ) {
      const candidate =
        prioritized[(startIndex + offset) % prioritized.length];
      const key = buildMediaKey(
        candidate.source,
        candidate.externalId,
        candidate.type,
      );
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      batch.push(candidate);
    }

    return {
      visibleRecommendations: batch,
      canRefreshRecommendations:
        prioritized.length > RECOMMENDATIONS_BATCH_SIZE,
    };
  }, [existingMediaKeys, openCycle, recommendations, searchType, sessionAddedKeys]);

  function renderMediaResultCard(
    item: UnifiedMediaItem,
    keepInRecommendationsBatch = false,
  ) {
    const mediaKey = buildMediaKey(item.source, item.externalId, item.type);
    const isAlreadyInLibrary = existingMediaKeys.has(mediaKey);
    const isAdding = addingKeys.has(mediaKey);

    return (
      <div
        key={mediaKey}
        className="flex min-w-0 max-w-full items-center gap-2.5 overflow-hidden rounded-2xl border border-line bg-canvas/85 p-2.5 transition hover:border-line-strong sm:gap-3"
      >
        <div className="relative aspect-[2/3] w-11 shrink-0 overflow-hidden rounded-lg border border-line bg-elevated">
          {item.posterUrl ? (
            <Image
              src={item.posterUrl}
              alt={item.title}
              fill
              sizes="44px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center px-0.5 text-center text-[8px] font-semibold uppercase text-ink-muted">
              {t.library.search.noPoster}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1 overflow-hidden">
          <p
            title={item.title}
            className="line-clamp-2 break-words font-display text-[13px] font-bold leading-snug text-ink sm:text-sm"
          >
            {item.title}
          </p>
          <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-ink-secondary">
            <span
              className={`inline-flex h-5 shrink-0 items-center rounded border px-1.5 text-[10px] font-semibold leading-none whitespace-nowrap ${MEDIA_TYPE_BADGE_STYLES[item.type]}`}
            >
              {typeLabels[item.type]}
            </span>
            {item.releaseYear ? (
              <span className="shrink-0 font-mono text-[11px] tabular-nums">
                {item.releaseYear}
              </span>
            ) : null}
            {item.type !== 'movie' &&
            item.totalEpisodes !== null &&
            item.totalEpisodes > 0 ? (
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-muted">
                · {item.totalEpisodes} {t.library.search.episodesShort}
              </span>
            ) : null}
          </div>
        </div>

        <div className="shrink-0">
          {isAlreadyInLibrary ? (
            <span className="inline-flex h-8 shrink-0 items-center justify-center rounded-xl border border-status-completed/35 bg-status-completed-soft px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap text-status-completed">
              {t.library.search.saved}
            </span>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              disabled={isAdding}
              onClick={() =>
                handleAddFromCard(item, mediaKey, keepInRecommendationsBatch)
              }
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-xl bg-accent px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 sm:px-3 sm:text-xs"
            >
              {isAdding ? t.library.search.saving : t.library.search.add}
            </motion.button>
          )}
        </div>
      </div>
    );
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 40);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const trimmed = query.trim();

    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);

      try {
        const params = new URLSearchParams({
          q: trimmed,
          type: searchType,
          limit: '12',
        });

        const response = await fetch(`/api/search?${params.toString()}`, {
          method: 'GET',
          signal: controller.signal,
        });

        if (!response.ok) {
          let message = t.library.search.searchFailed;
          try {
            const errorBody = (await response.json()) as {
              error?: { message?: string };
            };
            if (errorBody.error?.message) {
              message = errorBody.error.message;
            }
          } catch {
            // Keep fallback message
          }
          setSearchError(message);
          setResults([]);
          setHasSearched(true);
          return;
        }

        const data = (await response.json()) as UnifiedSearchPayload;
        setResults(data.items);
        setHasSearched(true);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setSearchError(t.library.search.networkError);
        setResults([]);
        setHasSearched(true);
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [
    open,
    query,
    searchType,
    t.library.search.networkError,
    t.library.search.searchFailed,
  ]);

  return (
    <>
      {!hideTrigger ? (
        <SpotlightSearchTrigger onClick={() => setOpen(true)} />
      ) : null}

      <AnimatePresence>
        {open ? (
          <motion.div
            key="spotlight-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={t.library.search.spotlightTitle}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setOpen(false);
              }
            }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-md sm:items-start sm:px-4 sm:pt-[8vh] dark:bg-black/75"
          >
            <motion.div
              key="spotlight-panel"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
              transition={SPRING_MODAL}
              className="velvet-surface flex h-[92dvh] w-full min-w-0 max-w-3xl flex-col overflow-hidden rounded-t-3xl border-line-strong text-ink shadow-2xl sm:h-auto sm:max-h-[82vh] sm:rounded-3xl"
            >
              {/* Spotlight Search Input Header */}
              <div className="min-w-0 border-b border-line bg-elevated/45 px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="relative min-w-0 flex-1">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="none"
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-accent-bright"
                    >
                      <circle
                        cx="9"
                        cy="9"
                        r="5.8"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      />
                      <path
                        d="M13.5 13.5L17 17"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>

                    <input
                      ref={inputRef}
                      type="text"
                      inputMode="search"
                      enterKeyHint="search"
                      value={query}
                      onChange={(event) =>
                        handleQueryChange(event.target.value)
                      }
                      placeholder={t.library.search.placeholder}
                      aria-label={t.library.search.inputAria}
                      className="h-12 w-full min-w-0 rounded-2xl border border-line-strong bg-surface pl-10 pr-10 text-sm font-medium text-ink shadow-xs placeholder:text-ink-muted transition focus:border-accent-bright focus:outline-none sm:text-base dark:bg-canvas"
                    />

                    {query.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          handleQueryChange('');
                          inputRef.current?.focus();
                        }}
                        aria-label={t.library.search.closeSearch}
                        className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition hover:bg-elevated hover:text-ink"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 16 16"
                          fill="none"
                          className="h-3.5 w-3.5"
                        >
                          <path
                            d="M4.5 4.5l7 7M11.5 4.5l-7 7"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                          />
                        </svg>
                      </button>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label={t.library.search.closeSearch}
                    className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line-strong bg-surface text-xs font-semibold text-ink shadow-xs transition hover:border-accent-bright/70 hover:bg-elevated sm:w-auto sm:px-3.5"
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

                {/* Format Pills with SlidingTabPill */}
                <div className="mt-3 flex min-w-0 items-center justify-between gap-2">
                  <div
                    role="group"
                    aria-label={t.library.search.typeGroupAria}
                    className="no-scrollbar flex h-9 w-full min-w-0 max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-line bg-canvas p-1 sm:w-auto"
                  >
                    {searchTypeOptions.map((option) => {
                      const isActive = searchType === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => setSearchType(option.value)}
                          className={`relative inline-flex h-full flex-1 shrink-0 items-center justify-center rounded-lg px-3 text-xs font-semibold leading-none whitespace-nowrap transition sm:flex-none ${
                            isActive
                              ? 'text-accent-ink'
                              : 'text-ink-secondary hover:text-ink'
                          }`}
                        >
                          {isActive ? (
                            <SlidingTabPill
                              layoutId="spotlight-format-pill"
                              className="absolute inset-0 rounded-lg bg-accent shadow-xs"
                            />
                          ) : null}
                          <span className="relative z-10">{option.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {isSearching ? (
                    <span className="hidden shrink-0 items-center gap-1.5 text-xs font-medium text-ink-secondary sm:inline-flex">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-bright" />
                      {t.library.search.searching}
                    </span>
                  ) : results.length > 0 ? (
                    <span className="hidden shrink-0 font-mono text-[11px] font-medium tabular-nums text-ink-muted sm:inline">
                      {t.library.search.unifiedResultsLabel} ({results.length})
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Scrollable Results & States */}
              <div className="min-w-0 flex-1 overflow-y-auto p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-5">
                {searchError ? (
                  <div
                    role="alert"
                    className="rounded-2xl border border-status-dropped/35 bg-status-dropped-soft px-4 py-3 text-xs font-medium text-status-dropped"
                  >
                    {searchError}
                  </div>
                ) : isSearching ? (
                  <div className="grid min-w-0 w-full grid-cols-[minmax(0,1fr)] gap-2.5 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
                    {Array.from({ length: 6 }).map((_, index) => (
                      <div
                        key={index}
                        className="flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-canvas/70 p-2.5"
                      >
                        <div className="velvet-shimmer aspect-[2/3] w-11 shrink-0 rounded-lg" />
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="velvet-shimmer h-3.5 w-3/4 rounded-md" />
                          <div className="velvet-shimmer h-3 w-1/2 rounded-md" />
                        </div>
                        <div className="velvet-shimmer h-8 w-20 shrink-0 rounded-lg" />
                      </div>
                    ))}
                  </div>
                ) : results.length > 0 ? (
                  <div className="grid min-w-0 w-full grid-cols-[minmax(0,1fr)] gap-2.5 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
                    {results.map((item) => renderMediaResultCard(item, false))}
                  </div>
                ) : hasSearched ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <EmptyStateArt variant="frame" className="h-16 w-16" />
                    <p className="mt-3 max-w-md break-words text-xs font-medium text-ink-secondary">
                      {t.library.search.noResultsPrefix} &ldquo;{query.trim()}
                      &rdquo;
                      {t.library.search.noResultsSuffix}
                    </p>
                  </div>
                ) : visibleRecommendations.length > 0 ? (
                  <div className="min-w-0">
                    <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="h-4 w-1 shrink-0 rounded-full bg-accent"
                        />
                        <h3 className="truncate font-display text-sm font-bold text-ink">
                          {t.library.search.recommendationsTitle}
                        </h3>
                        <span className="hidden shrink-0 rounded-md border border-line bg-elevated px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-muted sm:inline-flex">
                          {t.library.search.recommendationsSubtitle}
                        </span>
                      </div>

                      {canRefreshRecommendations ? (
                        <button
                          type="button"
                          onClick={handleRefreshRecommendations}
                          aria-label={
                            t.library.search.recommendationsRefreshAria
                          }
                          title={t.library.search.recommendationsRefreshAria}
                          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-2.5 text-xs font-semibold leading-none whitespace-nowrap text-ink shadow-xs transition hover:border-accent-bright/70 hover:bg-elevated active:scale-95"
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            fill="none"
                            className="h-3.5 w-3.5 shrink-0"
                          >
                            <path
                              d="M15.75 10a5.75 5.75 0 1 1-1.39-3.75M15.75 4.25v2.5h-2.5"
                              stroke="currentColor"
                              strokeWidth="1.75"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span>{t.library.search.recommendationsRefresh}</span>
                        </button>
                      ) : null}
                    </div>

                    <div className="grid min-w-0 w-full grid-cols-[minmax(0,1fr)] gap-2.5 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
                      {visibleRecommendations.map((item) =>
                        renderMediaResultCard(item, true),
                      )}
                    </div>

                    <p className="mt-4 border-t border-line pt-3 text-center text-[11px] leading-relaxed text-ink-muted">
                      {t.library.search.recommendationsSearchHint}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-center sm:py-10">
                    <EmptyStateArt variant="frame" className="h-20 w-20" />
                    <h3 className="mt-3 font-display text-base font-bold text-ink">
                      {t.library.search.emptyTitle}
                    </h3>
                    <p className="mt-1.5 max-w-md text-xs leading-relaxed text-ink-secondary">
                      {t.library.search.emptyHint}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        {t.library.search.quickTipsLabel}:
                      </span>
                      {QUICK_SUGGESTIONS.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => {
                            handleQueryChange(suggestion);
                            inputRef.current?.focus();
                          }}
                          className="inline-flex h-7 items-center rounded-full border border-line-strong bg-surface px-3 text-xs font-medium text-ink shadow-xs transition hover:border-accent-bright/60 hover:bg-elevated dark:bg-elevated dark:hover:bg-surface"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
