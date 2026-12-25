'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import {
  MEDIA_TYPE_BADGE_STYLES,
  MEDIA_TYPE_LABELS,
} from '@/components/library/entry-card';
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
    <section className="space-y-4 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <input
            type="search"
            value={query}
            onChange={(event) => handleQueryChange(event.target.value)}
            placeholder="Adicionar ao catálogo — pesquisar filmes, séries ou anime (TMDB + AniList)…"
            aria-label="Pesquisar obras no catálogo global"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 transition focus:border-amber-400/70 focus:outline-none"
          />
          {isSearching ? (
            <span className="pointer-events-none absolute right-3.5 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 text-xs text-zinc-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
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
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  isActive
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'bg-zinc-950/80 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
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
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
        >
          {searchError}
        </div>
      ) : null}

      {hasSearched && !isSearching && !searchError && results.length === 0 ? (
        <p className="text-xs text-zinc-400">
          Nenhum resultado encontrado para &ldquo;{query.trim()}&rdquo;.
        </p>
      ) : null}

      {results.length > 0 ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Resultados unificados ({results.length})</span>
            <button
              type="button"
              onClick={() => handleQueryChange('')}
              className="text-zinc-400 transition hover:text-zinc-200"
            >
              Fechar pesquisa
            </button>
          </div>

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
                  className="flex items-center gap-3 rounded-xl border border-zinc-800/90 bg-zinc-950/85 p-3 transition hover:border-zinc-700"
                >
                  <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900">
                    {item.posterUrl ? (
                      <Image
                        src={item.posterUrl}
                        alt={item.title}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[9px] uppercase text-zinc-600">
                        N/A
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-sm font-medium text-zinc-100">
                      {item.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${MEDIA_TYPE_BADGE_STYLES[item.type]}`}
                      >
                        {MEDIA_TYPE_LABELS[item.type]}
                      </span>
                      {item.releaseYear ? (
                        <span className="font-mono text-[11px] tabular-nums">
                          {item.releaseYear}
                        </span>
                      ) : null}
                      {item.totalEpisodes ? (
                        <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                          · {item.totalEpisodes} ep.
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isAlreadyInLibrary ? (
                      <span className="inline-flex items-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-medium text-emerald-300">
                        Guardado
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={isAdding}
                        onClick={() => void onAddMedia(item)}
                        className="inline-flex items-center rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isAdding ? 'A guardar…' : '+ Adicionar'}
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
