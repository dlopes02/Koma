'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { VirtualizedMediaGrid } from '@/components/shared/virtualized-media-grid';
import { authClient } from '@/lib/auth-client';
import type {
  ApiErrorResponse,
  EntryStatus,
  MediaType,
  UnifiedMediaItem,
  UserEntryDTO,
} from '@/types/media';
import { EntryCard, type EntryOptimisticPatch } from './entry-card';
import { EntryDetailModal } from './entry-detail-modal';
import { buildMediaKey, MediaSearchBar } from './media-search-bar';

interface LibraryWorkspaceProps {
  user: {
    name: string;
    username: string;
  };
  initialEntries: UserEntryDTO[];
  initialNextCursor: string | null;
}

interface EntriesPagePayload {
  items: UserEntryDTO[];
  nextCursor: string | null;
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

const TYPE_FILTERS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'Todos os formatos' },
  { value: 'movie', label: 'Filmes' },
  { value: 'tv', label: 'Séries' },
  { value: 'anime', label: 'Anime' },
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'updated_desc', label: 'Recentes' },
  { value: 'score_desc', label: 'Melhor nota' },
  { value: 'title_asc', label: 'Título (A–Z)' },
];

async function extractErrorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  try {
    const body = (await response.json()) as Partial<ApiErrorResponse>;
    if (body.error?.message) {
      return body.error.message;
    }
  } catch {
    // Ignore non-JSON error body
  }
  return fallback;
}

function applyOptimisticPatch(
  entry: UserEntryDTO,
  patch: EntryOptimisticPatch,
): { nextEntry: UserEntryDTO } | { error: string } {
  const totalEpisodes = entry.media.totalEpisodes;

  let nextStatus: EntryStatus = patch.status ?? entry.status;
  let nextProgress: number = patch.progress ?? entry.progress;
  const nextScore: number | null =
    patch.score !== undefined ? patch.score : entry.score;
  const nextReview: string | null =
    patch.review !== undefined ? patch.review : entry.review;

  if (
    patch.status === 'completed' &&
    patch.progress === undefined &&
    entry.progress === 0 &&
    totalEpisodes !== null
  ) {
    nextProgress = totalEpisodes;
  }

  if (totalEpisodes !== null && nextProgress > totalEpisodes) {
    return {
      error: `O progresso não pode exceder ${totalEpisodes} episódios.`,
    };
  }

  if (
    patch.progress !== undefined &&
    patch.status === undefined &&
    totalEpisodes !== null &&
    nextProgress === totalEpisodes
  ) {
    nextStatus = 'completed';
  }

  return {
    nextEntry: {
      ...entry,
      status: nextStatus,
      progress: nextProgress,
      score: nextScore,
      review: nextReview,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function LibraryWorkspace({
  user,
  initialEntries,
  initialNextCursor,
}: LibraryWorkspaceProps) {
  const router = useRouter();
  const [entries, setEntries] = useState<UserEntryDTO[]>(initialEntries);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialNextCursor,
  );
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [sortOption, setSortOption] = useState<SortOption>('updated_desc');
  const [localQuery, setLocalQuery] = useState('');

  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [addingKeys, setAddingKeys] = useState<Set<string>>(() => new Set());
  const [toastError, setToastError] = useState<string | null>(null);
  const [copiedProfileLink, setCopiedProfileLink] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const entriesRef = useRef<UserEntryDTO[]>(initialEntries);
  const confirmedEntriesRef = useRef<Map<string, UserEntryDTO>>(
    new Map(initialEntries.map((entry) => [entry.id, entry])),
  );
  const patchQueuesRef = useRef<Map<string, Promise<void>>>(new Map());
  const pendingMutationsCountRef = useRef<Map<string, number>>(new Map());
  const loadingCursorRef = useRef<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const showErrorToast = useCallback((message: string) => {
    setToastError(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastError(null);
    }, 5000);
  }, []);

  const handleCopyPublicUrl = useCallback(async () => {
    try {
      const publicUrl = `${window.location.origin}/u/${user.username}`;
      await navigator.clipboard.writeText(publicUrl);
      setCopiedProfileLink(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedProfileLink(false);
      }, 2200);
    } catch {
      showErrorToast('Não foi possível copiar o link do perfil.');
    }
  }, [showErrorToast, user.username]);

  const existingMediaKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const entry of entries) {
      keys.add(
        buildMediaKey(
          entry.media.source,
          entry.media.externalId,
          entry.media.type,
        ),
      );
    }
    return keys;
  }, [entries]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: entries.length,
      watching: 0,
      completed: 0,
      planned: 0,
      dropped: 0,
    };

    for (const entry of entries) {
      counts[entry.status] += 1;
    }

    return counts;
  }, [entries]);

  const filteredAndSortedEntries = useMemo(() => {
    const normalizedQuery = localQuery.trim().toLowerCase();

    const filtered = entries.filter((entry) => {
      if (statusFilter !== 'all' && entry.status !== statusFilter) {
        return false;
      }
      if (typeFilter !== 'all' && entry.media.type !== typeFilter) {
        return false;
      }
      if (
        normalizedQuery.length > 0 &&
        !entry.media.title.toLowerCase().includes(normalizedQuery)
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((left, right) => {
      if (sortOption === 'title_asc') {
        return left.media.title.localeCompare(right.media.title, 'pt-PT', {
          sensitivity: 'base',
        });
      }

      if (sortOption === 'score_desc') {
        if (left.score === null && right.score === null) {
          return right.updatedAt.localeCompare(left.updatedAt);
        }
        if (left.score === null) {
          return 1;
        }
        if (right.score === null) {
          return -1;
        }
        if (right.score !== left.score) {
          return right.score - left.score;
        }
        return right.updatedAt.localeCompare(left.updatedAt);
      }

      return right.updatedAt.localeCompare(left.updatedAt);
    });

    return sorted;
  }, [entries, localQuery, sortOption, statusFilter, typeFilter]);

  const selectedEntry = useMemo(
    () =>
      selectedEntryId
        ? (entries.find((item) => item.id === selectedEntryId) ?? null)
        : null,
    [entries, selectedEntryId],
  );

  const handleLoadMore = useCallback(() => {
    if (
      !nextCursor ||
      isLoadingMore ||
      loadingCursorRef.current === nextCursor
    ) {
      return;
    }

    const cursorToFetch = nextCursor;
    loadingCursorRef.current = cursorToFetch;
    setIsLoadingMore(true);

    void (async () => {
      try {
        const params = new URLSearchParams({
          sort: 'updated_at',
          order: 'desc',
          limit: '60',
          cursor: cursorToFetch,
        });

        const response = await fetch(`/api/entries?${params.toString()}`, {
          method: 'GET',
        });

        if (!response.ok) {
          const message = await extractErrorMessage(
            response,
            'Não foi possível carregar mais obras da biblioteca.',
          );
          showErrorToast(message);
          return;
        }

        const page = (await response.json()) as EntriesPagePayload;
        for (const incoming of page.items) {
          if (!confirmedEntriesRef.current.has(incoming.id)) {
            confirmedEntriesRef.current.set(incoming.id, incoming);
          }
        }

        setEntries((prev) => {
          const existingIds = new Set(prev.map((item) => item.id));
          const merged = [...prev];
          for (const incoming of page.items) {
            if (!existingIds.has(incoming.id)) {
              merged.push(incoming);
            }
          }
          return merged;
        });
        setNextCursor(page.nextCursor);
      } catch {
        showErrorToast('Erro de ligação ao carregar a página seguinte.');
      } finally {
        loadingCursorRef.current = null;
        setIsLoadingMore(false);
      }
    })();
  }, [isLoadingMore, nextCursor, showErrorToast]);

  const handleAddMedia = useCallback(
    async (item: UnifiedMediaItem) => {
      const mediaKey = buildMediaKey(item.source, item.externalId, item.type);
      setAddingKeys((prev) => new Set(prev).add(mediaKey));

      try {
        const response = await fetch('/api/entries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            media: {
              externalId: item.externalId,
              source: item.source,
              type: item.type,
              title: item.title,
              posterUrl: item.posterUrl,
              releaseYear: item.releaseYear,
              totalEpisodes: item.totalEpisodes,
            },
            status: 'planned',
            progress: 0,
          }),
        });

        if (!response.ok) {
          const message = await extractErrorMessage(
            response,
            'Não foi possível adicionar a obra à biblioteca.',
          );
          showErrorToast(message);
          return;
        }

        const created = (await response.json()) as UserEntryDTO;
        confirmedEntriesRef.current.set(created.id, created);
        setEntries((prev) => [
          created,
          ...prev.filter((existing) => existing.id !== created.id),
        ]);
      } catch {
        showErrorToast('Erro de ligação ao adicionar a obra.');
      } finally {
        setAddingKeys((prev) => {
          const next = new Set(prev);
          next.delete(mediaKey);
          return next;
        });
      }
    },
    [showErrorToast],
  );

  const handleUpdateEntry = useCallback(
    (entryId: string, patch: EntryOptimisticPatch) => {
      const current = entriesRef.current.find((item) => item.id === entryId);
      if (!current) {
        return;
      }

      const optimisticResult = applyOptimisticPatch(current, patch);
      if ('error' in optimisticResult) {
        showErrorToast(optimisticResult.error);
        return;
      }

      if (!confirmedEntriesRef.current.has(entryId)) {
        confirmedEntriesRef.current.set(entryId, current);
      }

      const nextList = entriesRef.current.map((item) =>
        item.id === entryId ? optimisticResult.nextEntry : item,
      );
      entriesRef.current = nextList;
      setEntries(nextList);

      const previousCount = pendingMutationsCountRef.current.get(entryId) ?? 0;
      pendingMutationsCountRef.current.set(entryId, previousCount + 1);

      const previousQueue =
        patchQueuesRef.current.get(entryId) ?? Promise.resolve();

      const nextQueue = previousQueue
        .catch(() => {
          // Isolate previous failure so the queue remains operable
        })
        .then(async () => {
          try {
            const response = await fetch(`/api/entries/${entryId}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(patch),
            });

            if (!response.ok) {
              const message = await extractErrorMessage(
                response,
                'Não foi possível guardar a alteração.',
              );
              const fallbackConfirmed =
                confirmedEntriesRef.current.get(entryId);
              if (fallbackConfirmed) {
                setEntries((prev) =>
                  prev.map((item) =>
                    item.id === entryId ? fallbackConfirmed : item,
                  ),
                );
              }
              showErrorToast(message);
              return;
            }

            const serverConfirmed = (await response.json()) as UserEntryDTO;
            confirmedEntriesRef.current.set(entryId, serverConfirmed);

            const remaining =
              (pendingMutationsCountRef.current.get(entryId) ?? 1) - 1;
            if (remaining <= 0) {
              setEntries((prev) =>
                prev.map((item) =>
                  item.id === entryId ? serverConfirmed : item,
                ),
              );
            }
          } catch {
            const fallbackConfirmed = confirmedEntriesRef.current.get(entryId);
            if (fallbackConfirmed) {
              setEntries((prev) =>
                prev.map((item) =>
                  item.id === entryId ? fallbackConfirmed : item,
                ),
              );
            }
            showErrorToast(
              'Erro de ligação. O último estado confirmado foi restaurado.',
            );
          } finally {
            const updatedRemaining = Math.max(
              0,
              (pendingMutationsCountRef.current.get(entryId) ?? 1) - 1,
            );
            if (updatedRemaining === 0) {
              pendingMutationsCountRef.current.delete(entryId);
            } else {
              pendingMutationsCountRef.current.set(entryId, updatedRemaining);
            }
          }
        });

      patchQueuesRef.current.set(entryId, nextQueue);
    },
    [showErrorToast],
  );

  const handleDeleteEntry = useCallback(
    (entryId: string) => {
      const currentList = entriesRef.current;
      const previousIndex = currentList.findIndex(
        (item) => item.id === entryId,
      );
      if (previousIndex === -1) {
        return;
      }

      const confirmedSnapshot =
        confirmedEntriesRef.current.get(entryId) ?? currentList[previousIndex];
      if (!confirmedSnapshot) {
        return;
      }

      setEntries((prev) => prev.filter((item) => item.id !== entryId));
      if (selectedEntryId === entryId) {
        setSelectedEntryId(null);
      }

      const previousQueue =
        patchQueuesRef.current.get(entryId) ?? Promise.resolve();

      const deleteChain = previousQueue
        .catch(() => {})
        .then(async () => {
          try {
            const response = await fetch(`/api/entries/${entryId}`, {
              method: 'DELETE',
            });

            if (!response.ok) {
              const message = await extractErrorMessage(
                response,
                'Não foi possível remover a obra.',
              );
              setEntries((prev) => {
                if (prev.some((item) => item.id === confirmedSnapshot.id)) {
                  return prev;
                }
                const restored = [...prev];
                const insertAt = Math.min(previousIndex, restored.length);
                restored.splice(insertAt, 0, confirmedSnapshot);
                return restored;
              });
              showErrorToast(message);
              return;
            }

            confirmedEntriesRef.current.delete(entryId);
            patchQueuesRef.current.delete(entryId);
            pendingMutationsCountRef.current.delete(entryId);
          } catch {
            setEntries((prev) => {
              if (prev.some((item) => item.id === confirmedSnapshot.id)) {
                return prev;
              }
              const restored = [...prev];
              const insertAt = Math.min(previousIndex, restored.length);
              restored.splice(insertAt, 0, confirmedSnapshot);
              return restored;
            });
            showErrorToast(
              'Erro de ligação. A remoção foi revertida automaticamente.',
            );
          }
        });

      patchQueuesRef.current.set(entryId, deleteChain);
    },
    [selectedEntryId, showErrorToast],
  );

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await authClient.signOut();
      router.push('/login');
      router.refresh();
    } catch {
      showErrorToast('Não foi possível terminar sessão.');
      setIsSigningOut(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col bg-zinc-950 pb-16 text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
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
              Biblioteca
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center rounded-xl border border-zinc-800/90 bg-zinc-900/70 p-0.5">
              <Link
                href={`/u/${user.username}`}
                className="rounded-lg px-2.5 py-1 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 hover:text-amber-200"
              >
                Perfil público
              </Link>
              <button
                type="button"
                onClick={() => void handleCopyPublicUrl()}
                title="Copiar link do perfil público"
                aria-label="Copiar link do perfil público"
                className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                  copiedProfileLink
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                }`}
              >
                {copiedProfileLink ? 'Copiado!' : 'Copiar'}
              </button>
            </div>

            <div className="hidden text-right md:block">
              <p className="text-xs font-medium leading-none text-zinc-100">
                {user.name}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                @{user.username}
              </p>
            </div>

            <button
              type="button"
              disabled={isSigningOut}
              onClick={() => void handleSignOut()}
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-60"
            >
              {isSigningOut ? 'A sair…' : 'Sair'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <MediaSearchBar
          existingMediaKeys={existingMediaKeys}
          addingKeys={addingKeys}
          onAddMedia={handleAddMedia}
        />

        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/45 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Filtrar biblioteca por estado"
              className="flex flex-wrap items-center gap-1.5"
            >
              {STATUS_TABS.map((tab) => {
                const isActive = statusFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setStatusFilter(tab.value)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? 'bg-zinc-100 text-zinc-950'
                        : 'bg-zinc-950/70 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                        isActive
                          ? 'bg-zinc-950/15 text-zinc-900'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {statusCounts[tab.value]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={localQuery}
                onChange={(event) => setLocalQuery(event.target.value)}
                placeholder="Filtrar na biblioteca…"
                aria-label="Filtrar obras na biblioteca local"
                className="h-8 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400/70 focus:outline-none sm:w-44"
              />

              <label htmlFor="library-type-filter" className="sr-only">
                Filtrar por tipo
              </label>
              <select
                id="library-type-filter"
                value={typeFilter}
                onChange={(event) =>
                  setTypeFilter(event.target.value as TypeFilter)
                }
                className="h-8 rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 text-xs text-zinc-200 focus:border-amber-400/70 focus:outline-none"
              >
                {TYPE_FILTERS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <label htmlFor="library-sort-select" className="sr-only">
                Ordenar biblioteca
              </label>
              <select
                id="library-sort-select"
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

          {filteredAndSortedEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/20 px-6 py-16 text-center">
              <p className="text-sm font-medium text-zinc-200">
                {entries.length === 0
                  ? 'A tua biblioteca ainda está vazia.'
                  : 'Nenhuma obra corresponde aos filtros selecionados.'}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {entries.length === 0
                  ? 'Usa a pesquisa unificada acima para adicionar filmes, séries ou anime.'
                  : 'Experimenta ajustar o estado, formato ou termo de filtragem.'}
              </p>
            </div>
          ) : (
            <VirtualizedMediaGrid
              items={filteredAndSortedEntries}
              getItemKey={(entry) => entry.id}
              estimateRowHeight={216}
              hasNextPage={nextCursor !== null}
              isFetchingNextPage={isLoadingMore}
              onLoadMore={handleLoadMore}
              renderItem={(entry) => (
                <EntryCard
                  entry={entry}
                  onUpdate={handleUpdateEntry}
                  onOpenDetail={(clicked) => setSelectedEntryId(clicked.id)}
                />
              )}
            />
          )}
        </section>
      </main>

      <EntryDetailModal
        entry={selectedEntry}
        onClose={() => setSelectedEntryId(null)}
        onSave={handleUpdateEntry}
        onDelete={handleDeleteEntry}
      />

      {toastError ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-red-500/40 bg-zinc-900/95 px-4 py-3 text-sm text-red-200 shadow-lg shadow-black/60 backdrop-blur"
        >
          <span className="flex-1 text-xs leading-relaxed">{toastError}</span>
          <button
            type="button"
            onClick={() => setToastError(null)}
            aria-label="Fechar aviso"
            className="rounded-lg px-1.5 py-0.5 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            ✕
          </button>
        </div>
      ) : null}
    </div>
  );
}
