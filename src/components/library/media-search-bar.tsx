'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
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
}

const SEARCH_TYPE_OPTIONS: { value: SearchFilterType; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'movie', label: 'Filmes' },
  { value: 'tv', label: 'Séries' },
  { value: 'anime', label: 'Anime' },
];

const MEDIA_TYPE_LABELS: Record<MediaType, string> = {
  movie: 'Filme',
  tv: 'Série',
  anime: 'Anime',
};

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
}: MediaSearchBarProps) {
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState<SearchFilterType>('all');
  const [results, setResults] = useState<UnifiedMediaItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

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
          let message = 'Não foi possível concluir a pesquisa.';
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
        setSearchError('Erro de ligação ao pesquisar. Tenta novamente.');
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
  }, [query, searchType]);

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <input
            type="search"
            value={query}
            onChange={(event) => handleQueryChange(event.target.value)}
            placeholder="Pesquisar filmes, séries ou anime (mín. 2 caracteres)…"
            aria-label="Pesquisar obras"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          {isSearching ? (
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400">
              A pesquisar…
            </span>
          ) : null}
        </div>

        <div
          role="group"
          aria-label="Filtrar tipo de pesquisa"
          className="flex flex-wrap items-center gap-1.5"
        >
          {SEARCH_TYPE_OPTIONS.map((option) => {
            const isActive = searchType === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setSearchType(option.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  isActive
                    ? 'bg-indigo-500 text-white'
                    : 'bg-zinc-950 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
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
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300"
        >
          {searchError}
        </div>
      ) : null}

      {hasSearched && !isSearching && !searchError && results.length === 0 ? (
        <p className="text-sm text-zinc-400">
          Nenhum resultado encontrado para &quot;{query.trim()}&quot;.
        </p>
      ) : null}

      {results.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
                className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3"
              >
                <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded-md bg-zinc-900">
                  {item.posterUrl ? (
                    <Image
                      src={item.posterUrl}
                      alt={item.title}
                      fill
                      sizes="44px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-600">
                      Sem capa
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-sm font-medium text-zinc-100">
                    {item.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[11px] text-zinc-300">
                      {MEDIA_TYPE_LABELS[item.type]}
                    </span>
                    {item.releaseYear ? <span>{item.releaseYear}</span> : null}
                    {item.totalEpisodes ? (
                      <span>· {item.totalEpisodes} ep.</span>
                    ) : null}
                  </div>
                </div>

                <div className="shrink-0">
                  {isAlreadyInLibrary ? (
                    <span className="inline-flex items-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300">
                      Na biblioteca
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isAdding}
                      onClick={() => void onAddMedia(item)}
                      className="inline-flex items-center rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isAdding ? 'A adicionar…' : 'Adicionar'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
