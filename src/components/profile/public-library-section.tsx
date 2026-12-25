'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EntryCard } from '@/components/library/entry-card';
import { EntryDetailModal } from '@/components/library/entry-detail-modal';
import { useI18n } from '@/components/providers/preferences-provider';
import {
  VirtualizedMediaGrid,
  type MediaGridViewMode,
} from '@/components/shared/virtualized-media-grid';
import type {
  EntryStatus,
  MediaType,
  PublicProfileResponse,
  UserEntryDTO,
  UserProfileStatsDTO,
} from '@/types/media';

interface PublicLibrarySectionProps {
  username: string;
  stats: UserProfileStatsDTO;
  initialEntries: UserEntryDTO[];
  initialNextCursor: string | null;
}

type StatusFilter = 'all' | EntryStatus;
type TypeFilter = 'all' | MediaType;
type SortOption = 'updated_desc' | 'score_desc' | 'title_asc';

function mapSortParams(option: SortOption): {
  sort: 'updated_at' | 'score' | 'title';
  order: 'asc' | 'desc';
} {
  if (option === 'score_desc') {
    return { sort: 'score', order: 'desc' };
  }
  if (option === 'title_asc') {
    return { sort: 'title', order: 'asc' };
  }
  return { sort: 'updated_at', order: 'desc' };
}

export function PublicLibrarySection({
  username,
  stats,
  initialEntries,
  initialNextCursor,
}: PublicLibrarySectionProps) {
  const { t } = useI18n();
  const [entries, setEntries] = useState<UserEntryDTO[]>(initialEntries);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialNextCursor,
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [sortOption, setSortOption] = useState<SortOption>('updated_desc');
  const [viewMode, setViewMode] = useState<MediaGridViewMode>('gallery');
  const [localSearch, setLocalSearch] = useState('');
  const [isLoadingFilter, setIsLoadingFilter] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [selectedReviewEntry, setSelectedReviewEntry] =
    useState<UserEntryDTO | null>(null);

  const isInitialMountRef = useRef(true);
  const filterGenerationRef = useRef(0);
  const loadMoreAbortRef = useRef<AbortController | null>(null);
  const loadingCursorRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      loadMoreAbortRef.current?.abort();
    };
  }, []);

  const statusTabs: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: t.common.statuses.all },
    { value: 'watching', label: t.common.statuses.watching },
    { value: 'completed', label: t.common.statuses.completedPlural },
    { value: 'planned', label: t.common.statuses.plannedPlural },
    { value: 'dropped', label: t.common.statuses.droppedPlural },
  ];

  const typeOptions: { value: TypeFilter; label: string }[] = [
    { value: 'all', label: t.common.formats.all },
    { value: 'movie', label: t.common.formats.movies },
    { value: 'tv', label: t.common.formats.tvPlural },
    { value: 'anime', label: t.common.formats.anime },
  ];

  const sortOptions: { value: SortOption; label: string }[] = [
    { value: 'updated_desc', label: t.common.sorts.recent },
    { value: 'score_desc', label: t.common.sorts.topScore },
    { value: 'title_asc', label: t.common.sorts.titleAsc },
  ];

  const buildQueryString = useCallback(
    (cursor?: string) => {
      const { sort, order } = mapSortParams(sortOption);
      const params = new URLSearchParams({
        sort,
        order,
        limit: '48',
      });

      if (statusFilter !== 'all') {
        params.set('status', statusFilter);
      }
      if (typeFilter !== 'all') {
        params.set('type', typeFilter);
      }
      if (cursor) {
        params.set('cursor', cursor);
      }

      return params.toString();
    },
    [sortOption, statusFilter, typeFilter],
  );

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }

    filterGenerationRef.current += 1;
    loadMoreAbortRef.current?.abort();
    loadMoreAbortRef.current = null;
    loadingCursorRef.current = null;
    setIsLoadingMore(false);

    const controller = new AbortController();
    setIsLoadingFilter(true);
    setFetchError(null);

    void (async () => {
      try {
        const response = await fetch(
          `/api/users/${encodeURIComponent(username)}?${buildQueryString()}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          setFetchError(t.publicProfile.section.refreshError);
          return;
        }

        const data = (await response.json()) as PublicProfileResponse;
        setEntries(data.entries.items);
        setNextCursor(data.entries.nextCursor);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setFetchError(t.publicProfile.section.networkError);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingFilter(false);
        }
      }
    })();

    return () => {
      controller.abort();
    };
  }, [
    buildQueryString,
    t.publicProfile.section.networkError,
    t.publicProfile.section.refreshError,
    username,
  ]);

  const handleLoadMore = useCallback(() => {
    if (
      !nextCursor ||
      isLoadingMore ||
      isLoadingFilter ||
      loadingCursorRef.current === nextCursor
    ) {
      return;
    }

    const cursorToLoad = nextCursor;
    const generationAtStart = filterGenerationRef.current;
    const controller = new AbortController();
    loadMoreAbortRef.current?.abort();
    loadMoreAbortRef.current = controller;
    loadingCursorRef.current = cursorToLoad;
    setIsLoadingMore(true);

    void (async () => {
      try {
        const response = await fetch(
          `/api/users/${encodeURIComponent(username)}?${buildQueryString(cursorToLoad)}`,
          { signal: controller.signal },
        );

        if (
          controller.signal.aborted ||
          generationAtStart !== filterGenerationRef.current
        ) {
          return;
        }

        if (!response.ok) {
          setFetchError(t.publicProfile.section.loadMoreError);
          return;
        }

        const data = (await response.json()) as PublicProfileResponse;
        if (generationAtStart !== filterGenerationRef.current) {
          return;
        }

        setEntries((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          const merged = [...prev];
          for (const incoming of data.entries.items) {
            if (!seen.has(incoming.id)) {
              merged.push(incoming);
            }
          }
          return merged;
        });
        setNextCursor(data.entries.nextCursor);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        if (generationAtStart === filterGenerationRef.current) {
          setFetchError(t.publicProfile.section.loadMoreError);
        }
      } finally {
        if (generationAtStart === filterGenerationRef.current) {
          loadingCursorRef.current = null;
          setIsLoadingMore(false);
        }
      }
    })();
  }, [
    buildQueryString,
    isLoadingFilter,
    isLoadingMore,
    nextCursor,
    t.publicProfile.section.loadMoreError,
    username,
  ]);

  const visibleEntries = useMemo(() => {
    const query = localSearch.trim().toLowerCase();
    if (!query) {
      return entries;
    }
    return entries.filter((entry) =>
      entry.media.title.toLowerCase().includes(query),
    );
  }, [entries, localSearch]);

  const tabCount = (tab: StatusFilter): number => {
    if (tab === 'all') {
      return stats.totalEntries;
    }
    return stats.byStatus[tab];
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-xs xl:flex-row xl:items-center xl:justify-between">
        <div
          role="tablist"
          aria-label={t.publicProfile.section.tabsAria}
          className="flex flex-wrap items-center gap-1.5"
        >
          {statusTabs.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.value)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-accent text-accent-ink shadow-xs'
                    : 'bg-elevated/80 text-ink-secondary hover:bg-elevated hover:text-ink'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    active
                      ? 'bg-black/20 text-accent-ink'
                      : 'bg-surface text-ink-muted'
                  }`}
                >
                  {tabCount(tab.value)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={localSearch}
            onChange={(event) => setLocalSearch(event.target.value)}
            placeholder={t.publicProfile.section.filterPlaceholder}
            aria-label={t.publicProfile.section.filterAria}
            className="h-9 w-full rounded-xl border border-line bg-canvas px-3.5 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none sm:w-48"
          />

          <select
            aria-label={t.publicProfile.section.typeAria}
            value={typeFilter}
            onChange={(event) =>
              setTypeFilter(event.target.value as TypeFilter)
            }
            className="h-9 rounded-xl border border-line bg-canvas px-3 text-xs text-ink focus:border-accent focus:outline-none"
          >
            {typeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            aria-label={t.publicProfile.section.sortAria}
            value={sortOption}
            onChange={(event) =>
              setSortOption(event.target.value as SortOption)
            }
            className="h-9 rounded-xl border border-line bg-canvas px-3 text-xs text-ink focus:border-accent focus:outline-none"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label={t.common.views.label}
            className="inline-flex h-9 items-center rounded-xl border border-line bg-elevated/80 p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'gallery'}
              onClick={() => setViewMode('gallery')}
              className={`h-full rounded-[9px] px-2.5 transition ${
                viewMode === 'gallery'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {t.common.views.gallery}
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'compact'}
              onClick={() => setViewMode('compact')}
              className={`h-full rounded-[9px] px-2.5 transition ${
                viewMode === 'compact'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {t.common.views.compact}
            </button>
          </div>
        </div>
      </div>

      {fetchError ? (
        <div
          role="alert"
          className="rounded-xl border border-status-dropped/35 bg-status-dropped-soft px-4 py-3 text-xs font-medium text-status-dropped"
        >
          {fetchError}
        </div>
      ) : null}

      {isLoadingFilter ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[2/3] animate-pulse rounded-2xl border border-line bg-surface"
            />
          ))}
        </div>
      ) : visibleEntries.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line-strong bg-surface/60 px-6 py-20 text-center">
          <p className="font-display text-base font-bold text-ink">
            {stats.totalEntries === 0
              ? t.publicProfile.section.emptyProfileTitle
              : t.publicProfile.section.emptyFilterTitle}
          </p>
          <p className="mt-1.5 text-xs text-ink-secondary">
            {stats.totalEntries === 0
              ? t.publicProfile.section.emptyProfileHint
              : t.publicProfile.section.emptyFilterHint}
          </p>
        </div>
      ) : (
        <VirtualizedMediaGrid
          items={visibleEntries}
          getItemKey={(entry) => entry.id}
          viewMode={viewMode}
          hasNextPage={nextCursor !== null}
          isFetchingNextPage={isLoadingMore}
          onLoadMore={handleLoadMore}
          renderItem={(entry) => (
            <EntryCard
              entry={entry}
              variant={viewMode}
              readOnly
              onOpenDetail={(selected) => setSelectedReviewEntry(selected)}
            />
          )}
        />
      )}

      <EntryDetailModal
        entry={selectedReviewEntry}
        readOnly
        onClose={() => setSelectedReviewEntry(null)}
      />
    </section>
  );
}
