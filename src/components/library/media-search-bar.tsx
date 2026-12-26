'use client';

import Image from 'next/image';
import { useEffect, useState, type RefObject } from 'react';
import { MEDIA_TYPE_BADGE_STYLES } from '@/components/library/entry-card';
import { useI18n } from '@/components/providers/preferences-provider';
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

interface MediaSearchBarProps {
  existingMediaKeys: Set<string>;
  addingKeys: Set<string>;
  onAddMedia: (item: UnifiedMediaItem) => Promise<void>;
  inputRef?: RefObject<HTMLInputElement | null>;
}

export function buildMediaKey(
  source: string,
  externalId: string,
  type: string,
): string {
  return `${source}:${externalId}:${type}`;
}

export function MediaSearchBar({
  existingMediaKeys,
  addingKeys,
  onAddMedia,
  inputRef,
}: MediaSearchBarProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState<SearchFilterType>('all');
  const [results, setResults] = useState<UnifiedMediaItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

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
    setQuery(nextValue);
    if (nextValue.trim().length < 2) {
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
      setHasSearched(false);
    }
  }

  useEffect(() => {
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
    query,
    searchType,
    t.library.search.networkError,
    t.library.search.searchFailed,
  ]);

  const inputPaddingRight = isSearching
    ? 'pr-10 sm:pr-28'
    : query.length > 0
      ? 'pr-10'
      : 'pr-3.5 sm:pr-12';

  return (
    <section className="min-w-0 w-full space-y-3.5 rounded-2xl border border-line bg-surface/90 p-3 shadow-xs sm:p-3.5">
      <div className="flex min-w-0 flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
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

          <input
            ref={inputRef}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            value={query}
            onChange={(event) => handleQueryChange(event.target.value)}
            placeholder={t.library.search.placeholder}
            aria-label={t.library.search.inputAria}
            className={`h-10 w-full min-w-0 rounded-xl border border-line bg-canvas pl-10 text-sm text-ink placeholder:text-ink-muted transition focus:border-accent-bright focus:outline-none ${inputPaddingRight}`}
          />

          {isSearching ? (
            <span className="pointer-events-none absolute right-3 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 text-xs font-medium text-ink-secondary">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-bright" />
              <span className="hidden sm:inline">
                {t.library.search.searching}
              </span>
            </span>
          ) : query.length > 0 ? (
            <button
              type="button"
              onClick={() => handleQueryChange('')}
              aria-label={t.library.search.closeSearch}
              title={t.library.search.closeSearch}
              className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition hover:bg-elevated hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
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
          ) : (
            <kbd
              title={t.library.search.shortcutHint}
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 hidden h-6 -translate-y-1/2 items-center gap-1 rounded-lg border border-line bg-elevated px-2 font-mono text-[10px] font-semibold text-ink-muted sm:inline-flex"
            >
              ⌘K
            </kbd>
          )}
        </div>

        <div
          role="group"
          aria-label={t.library.search.typeGroupAria}
          className="no-scrollbar flex h-10 w-full min-w-0 max-w-full shrink-0 items-center gap-1 overflow-x-auto rounded-xl border border-line bg-canvas p-1 lg:w-auto"
        >
          {searchTypeOptions.map((option) => {
            const isActive = searchType === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSearchType(option.value)}
                className={`inline-flex h-full flex-1 shrink-0 items-center justify-center rounded-lg px-2 text-xs font-semibold leading-none whitespace-nowrap transition sm:px-3 lg:flex-none ${
                  isActive
                    ? 'bg-accent text-accent-ink shadow-xs'
                    : 'text-ink-secondary hover:bg-elevated hover:text-ink'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {searchError ? (
        <div
          role="alert"
          className="rounded-xl border border-status-dropped/35 bg-status-dropped-soft px-3.5 py-2.5 text-xs font-medium text-status-dropped"
        >
          {searchError}
        </div>
      ) : null}

      {hasSearched && !isSearching && !searchError && results.length === 0 ? (
        <p className="break-words px-1 text-xs text-ink-secondary">
          {t.library.search.noResultsPrefix} &ldquo;{query.trim()}&rdquo;
          {t.library.search.noResultsSuffix}
        </p>
      ) : null}

      {results.length > 0 ? (
        <div className="min-w-0 space-y-3 border-t border-line pt-3">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <span className="min-w-0 truncate font-mono font-medium">
              {t.library.search.unifiedResultsLabel} ({results.length})
            </span>
            <button
              type="button"
              onClick={() => handleQueryChange('')}
              className="inline-flex h-7 shrink-0 items-center rounded-lg px-2 text-xs font-semibold leading-none whitespace-nowrap text-ink-secondary transition hover:bg-elevated hover:text-accent-bright"
            >
              {t.library.search.closeSearch}
            </button>
          </div>

          <div className="grid min-w-0 w-full grid-cols-[minmax(0,1fr)] gap-2.5 sm:grid-cols-[repeat(2,minmax(0,1fr))] xl:grid-cols-[repeat(3,minmax(0,1fr))] 2xl:grid-cols-[repeat(4,minmax(0,1fr))]">
            {results.map((item) => {
              const mediaKey = buildMediaKey(
                item.source,
                item.externalId,
                item.type,
              );
              const isAlreadyInLibrary = existingMediaKeys.has(mediaKey);
              const isAdding = addingKeys.has(mediaKey);

              return (
                <div
                  key={mediaKey}
                  className="flex min-w-0 max-w-full items-center gap-2.5 overflow-hidden rounded-xl border border-line bg-canvas/90 p-2.5 transition hover:border-line-strong sm:gap-3"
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
                      {item.totalEpisodes ? (
                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-muted">
                          · {item.totalEpisodes} {t.library.search.episodesShort}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isAlreadyInLibrary ? (
                      <span className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-status-completed/35 bg-status-completed-soft px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap text-status-completed">
                        {t.library.search.saved}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={isAdding}
                        onClick={() => void onAddMedia(item)}
                        className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-accent px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap text-accent-ink transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 sm:px-3 sm:text-xs"
                      >
                        {isAdding
                          ? t.library.search.saving
                          : t.library.search.add}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
