'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EntryCard } from '@/components/library/entry-card';
import { EntryDetailModal } from '@/components/library/entry-detail-modal';
import { VirtualizedMediaGrid } from '@/components/shared/virtualized-media-grid';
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

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'watching', label: 'A ver' },
  { value: 'completed', label: 'Concluídos' },
  { value: 'planned', label: 'Planeados' },
  { value: 'dropped', label: 'Abandonados' },
];

const TYPE_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'Todos os formatos' },
  { value: 'movie', label: 'Filmes' },
  { value: 'tv', label: 'Séries' },
  { value: 'anime', label: 'Anime' },
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'updated_desc', label: 'Atualizados recentemente' },
  { value: 'score_desc', label: 'Melhor nota' },
  { value: 'title_asc', label: 'Título (A–Z)' },
];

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
  const [entries, setEntries] = useState<UserEntryDTO[]>(initialEntries);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialNextCursor,
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [sortOption, setSortOption] = useState<SortOption>('updated_desc');
  const [localSearch, setLocalSearch] = useState('');
  const [isLoadingFilter, setIsLoadingFilter] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [selectedReviewEntry, setSelectedReviewEntry] =
    useState<UserEntryDTO | null>(null);

  const isInitialMountRef = useRef(true);
  const loadingCursorRef = useRef<string | null>(null);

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

    const controller = new AbortController();
    setIsLoadingFilter(true);
    setFetchError(null);
    loadingCursorRef.current = null;

    void (async () => {
      try {
        const response = await fetch(
          `/api/users/${encodeURIComponent(username)}?${buildQueryString()}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          setFetchError('Não foi possível atualizar a lista pública.');
          return;
        }

        const data = (await response.json()) as PublicProfileResponse;
        setEntries(data.entries.items);
        setNextCursor(data.entries.nextCursor);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setFetchError('Erro de ligação ao carregar entradas.');
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingFilter(false);
        }
      }
    })();

    return () => {
      controller.abort();
    };
  }, [buildQueryString, username]);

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
    loadingCursorRef.current = cursorToLoad;
    setIsLoadingMore(true);

    void (async () => {
      try {
        const response = await fetch(
          `/api/users/${encodeURIComponent(username)}?${buildQueryString(cursorToLoad)}`,
        );

        if (!response.ok) {
          setFetchError('Não foi possível carregar mais entradas.');
          return;
        }

        const data = (await response.json()) as PublicProfileResponse;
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
      } catch {
        setFetchError('Erro de ligação ao carregar mais entradas.');
      } finally {
        loadingCursorRef.current = null;
        setIsLoadingMore(false);
      }
    })();
  }, [buildQueryString, isLoadingFilter, isLoadingMore, nextCursor, username]);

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
      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/45 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Filtrar biblioteca pública por estado"
          className="flex flex-wrap items-center gap-1.5"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.value)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'bg-zinc-950/70 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    active
                      ? 'bg-zinc-950/15 text-zinc-900'
                      : 'bg-zinc-800/90 text-zinc-400'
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
            placeholder="Filtrar título…"
            aria-label="Filtrar obras por título"
            className="h-8 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400/70 focus:outline-none sm:w-44"
          />

          <select
            aria-label="Filtrar por tipo de obra"
            value={typeFilter}
            onChange={(event) =>
              setTypeFilter(event.target.value as TypeFilter)
            }
            className="h-8 rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 text-xs text-zinc-200 focus:border-amber-400/70 focus:outline-none"
          >
            {TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Ordenar biblioteca pública"
            value={sortOption}
            onChange={(event) =>
              setSortOption(event.target.value as SortOption)
            }
            className="h-8 rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 text-xs text-zinc-200 focus:border-amber-400/70 focus:outline-none"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {fetchError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300"
        >
          {fetchError}
        </div>
      ) : null}

      {isLoadingFilter ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-40 animate-pulse rounded-2xl border border-zinc-800/60 bg-zinc-900/50"
            />
          ))}
        </div>
      ) : visibleEntries.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/20 px-6 py-16 text-center">
          <p className="text-sm font-medium text-zinc-200">
            {stats.totalEntries === 0
              ? 'Este perfil ainda não adicionou obras à biblioteca.'
              : 'Nenhuma obra corresponde aos filtros atuais.'}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {stats.totalEntries === 0
              ? 'As obras adicionadas aparecerão aqui automaticamente.'
              : 'Experimenta ajustar o estado, formato ou pesquisa.'}
          </p>
        </div>
      ) : (
        <VirtualizedMediaGrid
          items={visibleEntries}
          getItemKey={(entry) => entry.id}
          estimateRowHeight={184}
          hasNextPage={nextCursor !== null}
          isFetchingNextPage={isLoadingMore}
          onLoadMore={handleLoadMore}
          renderItem={(entry) => (
            <EntryCard
              entry={entry}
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
