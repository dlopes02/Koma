'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import type {
  ApiErrorResponse,
  EntryStatus,
  MediaType,
  UnifiedMediaItem,
  UserEntryDTO,
} from '@/types/media';
import { EntryCard, type EntryOptimisticPatch } from './entry-card';
import { buildMediaKey, MediaSearchBar } from './media-search-bar';

interface LibraryWorkspaceProps {
  user: {
    name: string;
    username: string;
  };
  initialEntries: UserEntryDTO[];
}

type StatusFilter = 'all' | EntryStatus;
type TypeFilter = 'all' | MediaType;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'watching', label: 'A ver' },
  { value: 'completed', label: 'Concluídos' },
  { value: 'planned', label: 'Planeados' },
  { value: 'dropped', label: 'Abandonados' },
];

const TYPE_FILTERS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'Todos os tipos' },
  { value: 'movie', label: 'Filmes' },
  { value: 'tv', label: 'Séries' },
  { value: 'anime', label: 'Anime' },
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
      updatedAt: new Date().toISOString(),
    },
  };
}

export function LibraryWorkspace({
  user,
  initialEntries,
}: LibraryWorkspaceProps) {
  const router = useRouter();
  const [entries, setEntries] = useState<UserEntryDTO[]>(initialEntries);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [addingKeys, setAddingKeys] = useState<Set<string>>(() => new Set());
  const [toastError, setToastError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const entriesRef = useRef<UserEntryDTO[]>(initialEntries);
  const mutationSeqRef = useRef<Map<string, number>>(new Map());
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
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

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (statusFilter !== 'all' && entry.status !== statusFilter) {
        return false;
      }
      if (typeFilter !== 'all' && entry.media.type !== typeFilter) {
        return false;
      }
      return true;
    });
  }, [entries, statusFilter, typeFilter]);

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

      const snapshot = current;
      const nextSeq = (mutationSeqRef.current.get(entryId) ?? 0) + 1;
      mutationSeqRef.current.set(entryId, nextSeq);

      setEntries((prev) =>
        prev.map((item) =>
          item.id === entryId ? optimisticResult.nextEntry : item,
        ),
      );

      void (async () => {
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
            if (mutationSeqRef.current.get(entryId) === nextSeq) {
              setEntries((prev) =>
                prev.map((item) => (item.id === entryId ? snapshot : item)),
              );
            }
            showErrorToast(message);
            return;
          }

          const updated = (await response.json()) as UserEntryDTO;
          if (mutationSeqRef.current.get(entryId) === nextSeq) {
            setEntries((prev) =>
              prev.map((item) => (item.id === entryId ? updated : item)),
            );
          }
        } catch {
          if (mutationSeqRef.current.get(entryId) === nextSeq) {
            setEntries((prev) =>
              prev.map((item) => (item.id === entryId ? snapshot : item)),
            );
          }
          showErrorToast(
            'Erro de ligação. A alteração foi revertida automaticamente.',
          );
        }
      })();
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

      const snapshot = currentList[previousIndex];
      if (!snapshot) {
        return;
      }

      const nextSeq = (mutationSeqRef.current.get(entryId) ?? 0) + 1;
      mutationSeqRef.current.set(entryId, nextSeq);

      setEntries((prev) => prev.filter((item) => item.id !== entryId));

      void (async () => {
        try {
          const response = await fetch(`/api/entries/${entryId}`, {
            method: 'DELETE',
          });

          if (!response.ok) {
            const message = await extractErrorMessage(
              response,
              'Não foi possível remover a obra.',
            );
            if (mutationSeqRef.current.get(entryId) === nextSeq) {
              setEntries((prev) => {
                if (prev.some((item) => item.id === snapshot.id)) {
                  return prev;
                }
                const restored = [...prev];
                const insertAt = Math.min(previousIndex, restored.length);
                restored.splice(insertAt, 0, snapshot);
                return restored;
              });
            }
            showErrorToast(message);
          }
        } catch {
          if (mutationSeqRef.current.get(entryId) === nextSeq) {
            setEntries((prev) => {
              if (prev.some((item) => item.id === snapshot.id)) {
                return prev;
              }
              const restored = [...prev];
              const insertAt = Math.min(previousIndex, restored.length);
              restored.splice(insertAt, 0, snapshot);
              return restored;
            });
          }
          showErrorToast(
            'Erro de ligação. A remoção foi revertida automaticamente.',
          );
        }
      })();
    },
    [showErrorToast],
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
    <div className="flex flex-1 flex-col bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/library"
              className="text-lg font-semibold tracking-tight text-zinc-50"
            >
              Koma
            </Link>
            <span className="hidden text-xs text-zinc-500 sm:inline">
              Biblioteca
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium leading-none text-zinc-100">
                {user.name}
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">@{user.username}</p>
            </div>
            <button
              type="button"
              disabled={isSigningOut}
              onClick={() => void handleSignOut()}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-60"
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
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? 'bg-zinc-100 text-zinc-950'
                        : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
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

            <div className="flex items-center gap-2">
              <label htmlFor="library-type-filter" className="sr-only">
                Filtrar por tipo
              </label>
              <select
                id="library-type-filter"
                value={typeFilter}
                onChange={(event) =>
                  setTypeFilter(event.target.value as TypeFilter)
                }
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 focus:border-indigo-500 focus:outline-none"
              >
                {TYPE_FILTERS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/20 px-6 py-16 text-center">
              <p className="text-sm font-medium text-zinc-200">
                {entries.length === 0
                  ? 'A tua biblioteca ainda está vazia.'
                  : 'Nenhuma obra corresponde aos filtros selecionados.'}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {entries.length === 0
                  ? 'Usa a barra de pesquisa acima para adicionar filmes, séries ou anime.'
                  : 'Experimenta mudar o filtro de estado ou tipo.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredEntries.map((entry) => (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  onUpdate={handleUpdateEntry}
                  onDelete={handleDeleteEntry}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {toastError ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-red-500/40 bg-zinc-900 px-4 py-3 text-sm text-red-200 shadow-lg shadow-black/50"
        >
          <span className="flex-1">{toastError}</span>
          <button
            type="button"
            onClick={() => setToastError(null)}
            aria-label="Fechar aviso"
            className="rounded px-1.5 py-0.5 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            ✕
          </button>
        </div>
      ) : null}
    </div>
  );
}
