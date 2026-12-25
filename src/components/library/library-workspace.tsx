'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';
import {
  VirtualizedMediaGrid,
  type MediaGridViewMode,
} from '@/components/shared/virtualized-media-grid';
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
import {
  computeUserInitials,
  ProfileSettingsModal,
  type EditableUserProfile,
} from './profile-settings-modal';

type StatusFilter = 'all' | EntryStatus;
type TypeFilter = 'all' | MediaType;
type SortOption = 'updated_desc' | 'score_desc' | 'title_asc';

interface LibraryStatsSummary {
  totalEpisodesWatched: number;
  averageScore: number | null;
  ratedCount: number;
  scoreSum: number;
}

function computeAverageScore(
  scoreSum: number,
  ratedCount: number,
): number | null {
  if (ratedCount <= 0 || scoreSum <= 0) {
    return null;
  }
  return Math.round((scoreSum / ratedCount) * 100) / 100;
}

function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tagName = target.tagName;
  return (
    tagName === 'INPUT' ||
    tagName === 'TEXTAREA' ||
    tagName === 'SELECT' ||
    target.isContentEditable
  );
}

interface LibraryWorkspaceProps {
  user: {
    name: string;
    username: string;
    avatarUrl: string | null;
    bio: string | null;
  };
  initialEntries: UserEntryDTO[];
  initialNextCursor: string | null;
  initialStatusCounts: Record<StatusFilter, number>;
  initialTypeCounts: Record<MediaType, number>;
  initialStatsSummary: LibraryStatsSummary;
}

interface EntriesPagePayload {
  items: UserEntryDTO[];
  nextCursor: string | null;
}

const STATUS_DOT_CLASSES: Record<StatusFilter, string> = {
  all: 'bg-accent',
  watching: 'bg-status-watching',
  completed: 'bg-status-completed',
  planned: 'bg-status-planned',
  dropped: 'bg-status-dropped',
};

const FORMAT_DOT_CLASSES: Record<TypeFilter, string> = {
  all: 'bg-ink-secondary',
  movie: 'bg-format-movie',
  tv: 'bg-format-tv',
  anime: 'bg-format-anime',
};

const VIEW_MODE_STORAGE_KEY = 'koma-library-view';
const VIEW_MODE_EVENT = 'koma:view-mode-change';

function readStoredViewMode(): MediaGridViewMode {
  if (typeof window === 'undefined') {
    return 'gallery';
  }
  try {
    const raw = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    if (raw === 'compact' || raw === 'gallery') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'gallery';
}

function subscribeViewMode(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === VIEW_MODE_STORAGE_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener(VIEW_MODE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(VIEW_MODE_EVENT, onStoreChange);
  };
}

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

function entryMatchesActiveFilters(
  entry: UserEntryDTO,
  statusFilter: StatusFilter,
  typeFilter: TypeFilter,
): boolean {
  if (statusFilter !== 'all' && entry.status !== statusFilter) {
    return false;
  }
  if (typeFilter !== 'all' && entry.media.type !== typeFilter) {
    return false;
  }
  return true;
}

function extractEntryMediaKey(entry: UserEntryDTO): string {
  return buildMediaKey(
    entry.media.source,
    entry.media.externalId,
    entry.media.type,
  );
}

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
  maxProgressMessage: (max: number) => string,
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
      error: maxProgressMessage(totalEpisodes),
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
  initialStatusCounts,
  initialTypeCounts,
  initialStatsSummary,
}: LibraryWorkspaceProps) {
  const router = useRouter();
  const { t, intlLocale } = useI18n();

  const [entries, setEntries] = useState<UserEntryDTO[]>(initialEntries);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialNextCursor,
  );
  const [statusCounts, setStatusCounts] =
    useState<Record<StatusFilter, number>>(initialStatusCounts);
  const [typeCounts, setTypeCounts] =
    useState<Record<MediaType, number>>(initialTypeCounts);
  const [statsSummary, setStatsSummary] =
    useState<LibraryStatsSummary>(initialStatsSummary);
  const [knownMediaKeys, setKnownMediaKeys] = useState<Set<string>>(
    () => new Set(initialEntries.map(extractEntryMediaKey)),
  );
  const [isLoadingFilter, setIsLoadingFilter] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [sortOption, setSortOption] = useState<SortOption>('updated_desc');
  const [localQuery, setLocalQuery] = useState('');
  const viewMode = useSyncExternalStore<MediaGridViewMode>(
    subscribeViewMode,
    readStoredViewMode,
    () => 'gallery',
  );

  const handleViewModeChange = useCallback((nextMode: MediaGridViewMode) => {
    try {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage write errors
    }
    window.dispatchEvent(new Event(VIEW_MODE_EVENT));
  }, []);

  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [profileUser, setProfileUser] = useState<EditableUserProfile>(user);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const [addingKeys, setAddingKeys] = useState<Set<string>>(() => new Set());
  const [toastError, setToastError] = useState<string | null>(null);
  const [toastSuccess, setToastSuccess] = useState<string | null>(null);
  const [copiedProfileLink, setCopiedProfileLink] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const entriesRef = useRef<UserEntryDTO[]>(initialEntries);
  const statusFilterRef = useRef<StatusFilter>('all');
  const typeFilterRef = useRef<TypeFilter>('all');
  const isInitialMountRef = useRef(true);
  const filterGenerationRef = useRef(0);
  const loadMoreAbortRef = useRef<AbortController | null>(null);
  const confirmedEntriesRef = useRef<Map<string, UserEntryDTO>>(
    new Map(initialEntries.map((entry) => [entry.id, entry])),
  );
  const trackedStatusRef = useRef<Map<string, EntryStatus>>(
    new Map(initialEntries.map((entry) => [entry.id, entry.status])),
  );
  const trackedProgressRef = useRef<Map<string, number>>(
    new Map(initialEntries.map((entry) => [entry.id, entry.progress])),
  );
  const trackedScoreRef = useRef<Map<string, number | null>>(
    new Map(initialEntries.map((entry) => [entry.id, entry.score])),
  );
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const localFilterInputRef = useRef<HTMLInputElement | null>(null);
  const patchQueuesRef = useRef<Map<string, Promise<void>>>(new Map());
  const pendingMutationsCountRef = useRef<Map<string, number>>(new Map());
  const loadingCursorRef = useRef<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const successToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);

  useEffect(() => {
    statusFilterRef.current = statusFilter;
  }, [statusFilter]);

  useEffect(() => {
    typeFilterRef.current = typeFilter;
  }, [typeFilter]);

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (selectedEntryId !== null || isProfileModalOpen) {
        return;
      }

      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isEditableKeyboardTarget(event.target)
      ) {
        event.preventDefault();
        localFilterInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [isProfileModalOpen, selectedEntryId]);

  useEffect(() => {
    return () => {
      loadMoreAbortRef.current?.abort();
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      if (successToastTimerRef.current) {
        clearTimeout(successToastTimerRef.current);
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

  const showSuccessToast = useCallback((message: string) => {
    setToastSuccess(message);
    if (successToastTimerRef.current) {
      clearTimeout(successToastTimerRef.current);
    }
    successToastTimerRef.current = setTimeout(() => {
      setToastSuccess(null);
    }, 3200);
  }, []);

  const handleProfileUpdated = useCallback(
    (updated: EditableUserProfile) => {
      setProfileUser(updated);
      setFailedAvatarUrl(null);
      showSuccessToast(t.library.messages.profileUpdated);
    },
    [showSuccessToast, t.library.messages.profileUpdated],
  );

  const registerKnownMediaKeys = useCallback(
    (incomingEntries: readonly UserEntryDTO[]) => {
      if (incomingEntries.length === 0) {
        return;
      }

      setKnownMediaKeys((prev) => {
        let mutated = false;
        let next = prev;
        for (const entry of incomingEntries) {
          const key = extractEntryMediaKey(entry);
          if (!next.has(key)) {
            if (!mutated) {
              next = new Set(prev);
              mutated = true;
            }
            next.add(key);
          }
        }
        return next;
      });
    },
    [],
  );

  const transitionStatusCount = useCallback(
    (entryId: string, nextStatus: EntryStatus) => {
      const prevStatus = trackedStatusRef.current.get(entryId);
      if (prevStatus === nextStatus) {
        return;
      }
      trackedStatusRef.current.set(entryId, nextStatus);
      if (!prevStatus) {
        return;
      }
      setStatusCounts((prev) => ({
        ...prev,
        [prevStatus]: Math.max(0, prev[prevStatus] - 1),
        [nextStatus]: prev[nextStatus] + 1,
      }));
    },
    [],
  );

  const transitionProgressCount = useCallback(
    (entryId: string, nextProgress: number) => {
      const prevProgress = trackedProgressRef.current.get(entryId);
      if (prevProgress === nextProgress) {
        return;
      }
      trackedProgressRef.current.set(entryId, nextProgress);
      if (prevProgress === undefined) {
        return;
      }
      const delta = nextProgress - prevProgress;
      setStatsSummary((prev) => ({
        ...prev,
        totalEpisodesWatched: Math.max(0, prev.totalEpisodesWatched + delta),
      }));
    },
    [],
  );

  const transitionScoreSummary = useCallback(
    (entryId: string, nextScore: number | null) => {
      if (!trackedScoreRef.current.has(entryId)) {
        trackedScoreRef.current.set(entryId, nextScore);
        return;
      }
      const prevScore = trackedScoreRef.current.get(entryId) ?? null;
      if (prevScore === nextScore) {
        return;
      }
      trackedScoreRef.current.set(entryId, nextScore);

      const ratedDelta =
        (nextScore !== null ? 1 : 0) - (prevScore !== null ? 1 : 0);
      const sumDelta = (nextScore ?? 0) - (prevScore ?? 0);

      setStatsSummary((prev) => {
        const nextRatedCount = Math.max(0, prev.ratedCount + ratedDelta);
        const nextScoreSum = Math.max(0, prev.scoreSum + sumDelta);
        return {
          ...prev,
          ratedCount: nextRatedCount,
          scoreSum: nextScoreSum,
          averageScore: computeAverageScore(nextScoreSum, nextRatedCount),
        };
      });
    },
    [],
  );

  const buildQueryString = useCallback(
    (cursor?: string) => {
      const { sort, order } = mapSortParams(sortOption);
      const params = new URLSearchParams({
        sort,
        order,
        limit: '60',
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

    void (async () => {
      try {
        const response = await fetch(`/api/entries?${buildQueryString()}`, {
          method: 'GET',
          signal: controller.signal,
        });

        if (!response.ok) {
          const message = await extractErrorMessage(
            response,
            t.library.messages.filterFailed,
          );
          showErrorToast(message);
          return;
        }

        const page = (await response.json()) as EntriesPagePayload;

        const nextConfirmed = new Map<string, UserEntryDTO>();
        for (const [
          id,
          pendingCount,
        ] of pendingMutationsCountRef.current.entries()) {
          if (pendingCount > 0) {
            const pendingConfirmed = confirmedEntriesRef.current.get(id);
            if (pendingConfirmed) {
              nextConfirmed.set(id, pendingConfirmed);
            }
          }
        }
        for (const incoming of page.items) {
          if (!nextConfirmed.has(incoming.id)) {
            nextConfirmed.set(incoming.id, incoming);
          }
          if ((pendingMutationsCountRef.current.get(incoming.id) ?? 0) === 0) {
            trackedStatusRef.current.set(incoming.id, incoming.status);
            trackedProgressRef.current.set(incoming.id, incoming.progress);
            trackedScoreRef.current.set(incoming.id, incoming.score);
          }
        }
        confirmedEntriesRef.current = nextConfirmed;

        registerKnownMediaKeys(page.items);
        entriesRef.current = page.items;
        setEntries(page.items);
        setNextCursor(page.nextCursor);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        showErrorToast(t.library.messages.filterNetworkError);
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
    registerKnownMediaKeys,
    showErrorToast,
    t.library.messages.filterFailed,
    t.library.messages.filterNetworkError,
  ]);

  const handleCopyPublicUrl = useCallback(async () => {
    try {
      const publicUrl = `${window.location.origin}/u/${profileUser.username}`;
      await navigator.clipboard.writeText(publicUrl);
      setCopiedProfileLink(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedProfileLink(false);
      }, 2200);
    } catch {
      showErrorToast(t.library.messages.copyFailed);
    }
  }, [profileUser.username, showErrorToast, t.library.messages.copyFailed]);

  const visibleEntries = useMemo(() => {
    const normalizedQuery = localQuery.trim().toLowerCase();
    if (!normalizedQuery) {
      return entries;
    }

    return entries.filter((entry) =>
      entry.media.title.toLowerCase().includes(normalizedQuery),
    );
  }, [entries, localQuery]);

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
      isLoadingFilter ||
      loadingCursorRef.current === nextCursor
    ) {
      return;
    }

    const cursorToFetch = nextCursor;
    const generationAtStart = filterGenerationRef.current;
    const controller = new AbortController();
    loadMoreAbortRef.current?.abort();
    loadMoreAbortRef.current = controller;
    loadingCursorRef.current = cursorToFetch;
    setIsLoadingMore(true);

    void (async () => {
      try {
        const response = await fetch(
          `/api/entries?${buildQueryString(cursorToFetch)}`,
          {
            method: 'GET',
            signal: controller.signal,
          },
        );

        if (
          controller.signal.aborted ||
          generationAtStart !== filterGenerationRef.current
        ) {
          return;
        }

        if (!response.ok) {
          const message = await extractErrorMessage(
            response,
            t.library.messages.loadMoreFailed,
          );
          showErrorToast(message);
          return;
        }

        const page = (await response.json()) as EntriesPagePayload;
        if (generationAtStart !== filterGenerationRef.current) {
          return;
        }

        for (const incoming of page.items) {
          if (!confirmedEntriesRef.current.has(incoming.id)) {
            confirmedEntriesRef.current.set(incoming.id, incoming);
          }
          if ((pendingMutationsCountRef.current.get(incoming.id) ?? 0) === 0) {
            trackedStatusRef.current.set(incoming.id, incoming.status);
            trackedProgressRef.current.set(incoming.id, incoming.progress);
            trackedScoreRef.current.set(incoming.id, incoming.score);
          }
        }
        registerKnownMediaKeys(page.items);

        setEntries((prev) => {
          const existingIds = new Set(prev.map((item) => item.id));
          const merged = [...prev];
          for (const incoming of page.items) {
            if (!existingIds.has(incoming.id)) {
              merged.push(incoming);
            }
          }
          entriesRef.current = merged;
          return merged;
        });
        setNextCursor(page.nextCursor);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        showErrorToast(t.library.messages.loadMoreNetworkError);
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
    registerKnownMediaKeys,
    showErrorToast,
    t.library.messages.loadMoreFailed,
    t.library.messages.loadMoreNetworkError,
  ]);

  const handleAddMedia = useCallback(
    async (item: UnifiedMediaItem) => {
      const mediaKey = buildMediaKey(item.source, item.externalId, item.type);
      setAddingKeys((prev) => new Set(prev).add(mediaKey));
      setStatusCounts((prev) => ({
        ...prev,
        all: prev.all + 1,
        planned: prev.planned + 1,
      }));
      setTypeCounts((prev) => ({
        ...prev,
        [item.type]: prev[item.type] + 1,
      }));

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
          setStatusCounts((prev) => ({
            ...prev,
            all: Math.max(0, prev.all - 1),
            planned: Math.max(0, prev.planned - 1),
          }));
          setTypeCounts((prev) => ({
            ...prev,
            [item.type]: Math.max(0, prev[item.type] - 1),
          }));
          const message = await extractErrorMessage(
            response,
            t.library.messages.addFailed,
          );
          showErrorToast(message);
          return;
        }

        const created = (await response.json()) as UserEntryDTO;
        confirmedEntriesRef.current.set(created.id, created);
        trackedStatusRef.current.set(created.id, created.status);
        trackedProgressRef.current.set(created.id, created.progress);
        trackedScoreRef.current.set(created.id, created.score);

        if (created.score !== null) {
          setStatsSummary((prev) => {
            const nextRatedCount = prev.ratedCount + 1;
            const nextScoreSum = prev.scoreSum + (created.score ?? 0);
            return {
              ...prev,
              ratedCount: nextRatedCount,
              scoreSum: nextScoreSum,
              averageScore: computeAverageScore(nextScoreSum, nextRatedCount),
            };
          });
        }

        if (created.status !== 'planned') {
          setStatusCounts((prev) => ({
            ...prev,
            planned: Math.max(0, prev.planned - 1),
            [created.status]: prev[created.status] + 1,
          }));
        }

        registerKnownMediaKeys([created]);

        if (
          entryMatchesActiveFilters(
            created,
            statusFilterRef.current,
            typeFilterRef.current,
          )
        ) {
          setEntries((prev) => {
            const next = [
              created,
              ...prev.filter((existing) => existing.id !== created.id),
            ];
            entriesRef.current = next;
            return next;
          });
        }
      } catch {
        setStatusCounts((prev) => ({
          ...prev,
          all: Math.max(0, prev.all - 1),
          planned: Math.max(0, prev.planned - 1),
        }));
        setTypeCounts((prev) => ({
          ...prev,
          [item.type]: Math.max(0, prev[item.type] - 1),
        }));
        showErrorToast(t.library.messages.addNetworkError);
      } finally {
        setAddingKeys((prev) => {
          const next = new Set(prev);
          next.delete(mediaKey);
          return next;
        });
      }
    },
    [
      registerKnownMediaKeys,
      showErrorToast,
      t.library.messages.addFailed,
      t.library.messages.addNetworkError,
    ],
  );

  const handleUpdateEntry = useCallback(
    (entryId: string, patch: EntryOptimisticPatch) => {
      const previousIndex = entriesRef.current.findIndex(
        (item) => item.id === entryId,
      );
      if (previousIndex === -1) {
        return;
      }

      const current = entriesRef.current[previousIndex];
      if (!current) {
        return;
      }

      const optimisticResult = applyOptimisticPatch(
        current,
        patch,
        (max) =>
          `${t.library.messages.maxProgressPrefix} ${max} ${t.library.messages.maxProgressSuffix}`,
      );
      if ('error' in optimisticResult) {
        showErrorToast(optimisticResult.error);
        return;
      }

      if (!confirmedEntriesRef.current.has(entryId)) {
        confirmedEntriesRef.current.set(entryId, current);
      }
      if (!trackedStatusRef.current.has(entryId)) {
        trackedStatusRef.current.set(entryId, current.status);
      }
      if (!trackedProgressRef.current.has(entryId)) {
        trackedProgressRef.current.set(entryId, current.progress);
      }
      if (!trackedScoreRef.current.has(entryId)) {
        trackedScoreRef.current.set(entryId, current.score);
      }

      transitionStatusCount(entryId, optimisticResult.nextEntry.status);
      transitionProgressCount(entryId, optimisticResult.nextEntry.progress);
      transitionScoreSummary(entryId, optimisticResult.nextEntry.score);

      const remainsVisible = entryMatchesActiveFilters(
        optimisticResult.nextEntry,
        statusFilterRef.current,
        typeFilterRef.current,
      );

      const nextList = remainsVisible
        ? entriesRef.current.map((item) =>
            item.id === entryId ? optimisticResult.nextEntry : item,
          )
        : entriesRef.current.filter((item) => item.id !== entryId);

      entriesRef.current = nextList;
      setEntries(nextList);

      const previousCount = pendingMutationsCountRef.current.get(entryId) ?? 0;
      pendingMutationsCountRef.current.set(entryId, previousCount + 1);

      const previousQueue =
        patchQueuesRef.current.get(entryId) ?? Promise.resolve();

      const restoreConfirmedEntry = (fallbackConfirmed: UserEntryDTO) => {
        transitionStatusCount(entryId, fallbackConfirmed.status);
        transitionProgressCount(entryId, fallbackConfirmed.progress);
        transitionScoreSummary(entryId, fallbackConfirmed.score);

        setEntries((prev) => {
          const matchesNow = entryMatchesActiveFilters(
            fallbackConfirmed,
            statusFilterRef.current,
            typeFilterRef.current,
          );
          const alreadyPresent = prev.some((item) => item.id === entryId);

          let next: UserEntryDTO[];
          if (matchesNow) {
            if (alreadyPresent) {
              next = prev.map((item) =>
                item.id === entryId ? fallbackConfirmed : item,
              );
            } else {
              next = [...prev];
              const insertAt = Math.min(previousIndex, next.length);
              next.splice(insertAt, 0, fallbackConfirmed);
            }
          } else {
            next = alreadyPresent
              ? prev.filter((item) => item.id !== entryId)
              : prev;
          }

          entriesRef.current = next;
          return next;
        });
      };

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
                t.library.messages.updateFailed,
              );
              const remaining =
                (pendingMutationsCountRef.current.get(entryId) ?? 1) - 1;
              const fallbackConfirmed =
                confirmedEntriesRef.current.get(entryId);
              if (fallbackConfirmed && remaining <= 0) {
                restoreConfirmedEntry(fallbackConfirmed);
              }
              showErrorToast(message);
              return;
            }

            const serverConfirmed = (await response.json()) as UserEntryDTO;
            confirmedEntriesRef.current.set(entryId, serverConfirmed);

            const remaining =
              (pendingMutationsCountRef.current.get(entryId) ?? 1) - 1;
            if (remaining <= 0) {
              transitionStatusCount(entryId, serverConfirmed.status);
              transitionProgressCount(entryId, serverConfirmed.progress);
              transitionScoreSummary(entryId, serverConfirmed.score);
              setEntries((prev) => {
                const matchesNow = entryMatchesActiveFilters(
                  serverConfirmed,
                  statusFilterRef.current,
                  typeFilterRef.current,
                );
                let next: UserEntryDTO[];
                if (matchesNow) {
                  next = prev.map((item) =>
                    item.id === entryId ? serverConfirmed : item,
                  );
                } else {
                  next = prev.filter((item) => item.id !== entryId);
                }
                entriesRef.current = next;
                return next;
              });
            }
          } catch {
            const remaining =
              (pendingMutationsCountRef.current.get(entryId) ?? 1) - 1;
            const fallbackConfirmed = confirmedEntriesRef.current.get(entryId);
            if (fallbackConfirmed && remaining <= 0) {
              restoreConfirmedEntry(fallbackConfirmed);
            }
            showErrorToast(t.library.messages.updateRollbackNetworkError);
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
    [
      showErrorToast,
      t.library.messages.maxProgressPrefix,
      t.library.messages.maxProgressSuffix,
      t.library.messages.updateFailed,
      t.library.messages.updateRollbackNetworkError,
      transitionProgressCount,
      transitionScoreSummary,
      transitionStatusCount,
    ],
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

      const deletedStatus =
        trackedStatusRef.current.get(entryId) ?? confirmedSnapshot.status;
      const deletedProgress =
        trackedProgressRef.current.get(entryId) ?? confirmedSnapshot.progress;
      const deletedScore = trackedScoreRef.current.has(entryId)
        ? (trackedScoreRef.current.get(entryId) ?? null)
        : confirmedSnapshot.score;
      const deletedType = confirmedSnapshot.media.type;
      const mediaKey = extractEntryMediaKey(confirmedSnapshot);

      trackedStatusRef.current.delete(entryId);
      trackedProgressRef.current.delete(entryId);
      trackedScoreRef.current.delete(entryId);
      setStatusCounts((prev) => ({
        ...prev,
        all: Math.max(0, prev.all - 1),
        [deletedStatus]: Math.max(0, prev[deletedStatus] - 1),
      }));
      setTypeCounts((prev) => ({
        ...prev,
        [deletedType]: Math.max(0, prev[deletedType] - 1),
      }));
      setStatsSummary((prev) => {
        const nextRatedCount =
          deletedScore !== null
            ? Math.max(0, prev.ratedCount - 1)
            : prev.ratedCount;
        const nextScoreSum =
          deletedScore !== null
            ? Math.max(0, prev.scoreSum - deletedScore)
            : prev.scoreSum;
        return {
          totalEpisodesWatched: Math.max(
            0,
            prev.totalEpisodesWatched - deletedProgress,
          ),
          ratedCount: nextRatedCount,
          scoreSum: nextScoreSum,
          averageScore: computeAverageScore(nextScoreSum, nextRatedCount),
        };
      });
      setKnownMediaKeys((prev) => {
        if (!prev.has(mediaKey)) {
          return prev;
        }
        const next = new Set(prev);
        next.delete(mediaKey);
        return next;
      });

      const optimisticList = currentList.filter((item) => item.id !== entryId);
      entriesRef.current = optimisticList;
      setEntries(optimisticList);
      if (selectedEntryId === entryId) {
        setSelectedEntryId(null);
      }

      const rollbackDelete = () => {
        const latestConfirmed =
          confirmedEntriesRef.current.get(entryId) ?? confirmedSnapshot;
        trackedStatusRef.current.set(entryId, latestConfirmed.status);
        trackedProgressRef.current.set(entryId, latestConfirmed.progress);
        trackedScoreRef.current.set(entryId, latestConfirmed.score);
        setStatusCounts((prev) => ({
          ...prev,
          all: prev.all + 1,
          [latestConfirmed.status]: prev[latestConfirmed.status] + 1,
        }));
        setTypeCounts((prev) => ({
          ...prev,
          [latestConfirmed.media.type]: prev[latestConfirmed.media.type] + 1,
        }));
        setStatsSummary((prev) => {
          const nextRatedCount =
            latestConfirmed.score !== null
              ? prev.ratedCount + 1
              : prev.ratedCount;
          const nextScoreSum =
            latestConfirmed.score !== null
              ? prev.scoreSum + latestConfirmed.score
              : prev.scoreSum;
          return {
            totalEpisodesWatched:
              prev.totalEpisodesWatched + latestConfirmed.progress,
            ratedCount: nextRatedCount,
            scoreSum: nextScoreSum,
            averageScore: computeAverageScore(nextScoreSum, nextRatedCount),
          };
        });
        registerKnownMediaKeys([latestConfirmed]);

        if (
          entryMatchesActiveFilters(
            latestConfirmed,
            statusFilterRef.current,
            typeFilterRef.current,
          )
        ) {
          setEntries((prev) => {
            if (prev.some((item) => item.id === latestConfirmed.id)) {
              return prev;
            }
            const restored = [...prev];
            const insertAt = Math.min(previousIndex, restored.length);
            restored.splice(insertAt, 0, latestConfirmed);
            entriesRef.current = restored;
            return restored;
          });
        }
      };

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
                t.library.messages.deleteFailed,
              );
              rollbackDelete();
              showErrorToast(message);
              return;
            }

            confirmedEntriesRef.current.delete(entryId);
            patchQueuesRef.current.delete(entryId);
            pendingMutationsCountRef.current.delete(entryId);
          } catch {
            rollbackDelete();
            showErrorToast(t.library.messages.deleteRollbackNetworkError);
          }
        });

      patchQueuesRef.current.set(entryId, deleteChain);
    },
    [
      registerKnownMediaKeys,
      selectedEntryId,
      showErrorToast,
      t.library.messages.deleteFailed,
      t.library.messages.deleteRollbackNetworkError,
    ],
  );

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await authClient.signOut();
      router.push('/login');
      router.refresh();
    } catch {
      showErrorToast(t.library.messages.signOutFailed);
      setIsSigningOut(false);
    }
  }

  const statusTabs: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: t.common.statuses.all },
    { value: 'watching', label: t.common.statuses.watching },
    { value: 'completed', label: t.common.statuses.completedPlural },
    { value: 'planned', label: t.common.statuses.plannedPlural },
    { value: 'dropped', label: t.common.statuses.droppedPlural },
  ];

  const typeFilters: { value: TypeFilter; label: string; count: number }[] = [
    {
      value: 'all',
      label: t.common.formats.all,
      count: statusCounts.all,
    },
    {
      value: 'movie',
      label: t.common.formats.movies,
      count: typeCounts.movie,
    },
    {
      value: 'tv',
      label: t.common.formats.tvPlural,
      count: typeCounts.tv,
    },
    {
      value: 'anime',
      label: t.common.formats.anime,
      count: typeCounts.anime,
    },
  ];

  const sortOptions: { value: SortOption; label: string }[] = [
    { value: 'updated_desc', label: t.common.sorts.recent },
    { value: 'score_desc', label: t.common.sorts.topScore },
    { value: 'title_asc', label: t.common.sorts.titleAsc },
  ];

  const initials = computeUserInitials(profileUser.name, profileUser.username);
  const totalForFormatBar = Math.max(
    1,
    typeCounts.movie + typeCounts.tv + typeCounts.anime,
  );
  const hasAnyEntries = statusCounts.all > 0;

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-canvas pb-16 text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex h-16 w-full max-w-[1920px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-display text-base font-bold tracking-tight text-ink"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent font-display text-xs font-extrabold text-accent-ink shadow-xs">
              K
            </span>
            <span>Koma</span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeLocaleControls compact />
            <button
              type="button"
              onClick={() => setIsProfileModalOpen(true)}
              aria-label={t.library.editProfile}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 text-xs font-medium text-ink transition hover:border-line-strong"
            >
              <span className="font-mono text-[11px] font-semibold text-accent">
                @{profileUser.username}
              </span>
            </button>
            <button
              type="button"
              disabled={isSigningOut}
              onClick={() => void handleSignOut()}
              className="inline-flex h-8 items-center rounded-xl border border-line bg-surface px-2.5 text-xs font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink disabled:opacity-60"
            >
              {isSigningOut ? t.library.signingOut : t.library.signOut}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[1920px] flex-1 gap-6 px-4 pt-5 sm:px-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8 lg:px-10 lg:pt-8">
        <aside className="hidden lg:block">
          <div className="sticky top-6 flex flex-col gap-5">
            <div className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3 shadow-xs">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-ink"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent font-display text-xs font-extrabold text-accent-ink">
                  K
                </span>
                <span>Koma</span>
                <span className="rounded-full border border-line bg-elevated px-2 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-ink-secondary">
                  {t.library.workspaceBadge}
                </span>
              </Link>
              <ThemeLocaleControls compact />
            </div>

            <div className="space-y-3.5 rounded-2xl border border-line bg-surface p-4 shadow-xs">
              <div className="flex items-center gap-3">
                {profileUser.avatarUrl &&
                failedAvatarUrl !== profileUser.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profileUser.avatarUrl}
                    alt={profileUser.name}
                    onError={() => setFailedAvatarUrl(profileUser.avatarUrl)}
                    className="h-11 w-11 shrink-0 rounded-xl border border-line-strong object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent/30 bg-accent-soft font-display text-sm font-bold text-accent">
                    {initials}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-bold text-ink">
                    {profileUser.name}
                  </p>
                  <p className="truncate font-mono text-xs text-ink-secondary">
                    @{profileUser.username}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <Link
                  href={`/u/${profileUser.username}`}
                  className="inline-flex items-center justify-center rounded-xl border border-line bg-elevated/80 px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-line-strong hover:text-accent"
                >
                  {t.library.publicProfile}
                </Link>
                <button
                  type="button"
                  onClick={() => void handleCopyPublicUrl()}
                  aria-label={t.library.copyLinkAria}
                  className={`inline-flex items-center justify-center rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
                    copiedProfileLink
                      ? 'border-status-completed/40 bg-status-completed-soft text-status-completed'
                      : 'border-line bg-elevated/80 text-ink-secondary hover:border-line-strong hover:text-ink'
                  }`}
                >
                  {copiedProfileLink ? t.library.copied : t.library.copyLink}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(true)}
                  className="flex items-center justify-center rounded-xl border border-line bg-canvas px-2.5 py-1.5 text-xs font-semibold text-ink-secondary transition hover:border-accent/50 hover:text-ink"
                >
                  <span>{t.library.editProfile}</span>
                </button>
                <button
                  type="button"
                  disabled={isSigningOut}
                  onClick={() => void handleSignOut()}
                  className="flex items-center justify-center rounded-xl border border-line bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition hover:border-status-dropped/45 hover:text-status-dropped disabled:opacity-60"
                >
                  {isSigningOut ? t.library.signingOut : t.library.signOut}
                </button>
              </div>
            </div>

            <nav
              aria-label={t.library.statusSectionTitle}
              className="space-y-1.5 rounded-2xl border border-line bg-surface p-3 shadow-xs"
            >
              <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
                {t.library.statusSectionTitle}
              </p>
              {statusTabs.map((tab) => {
                const isActive = statusFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setStatusFilter(tab.value)}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                      isActive
                        ? 'bg-accent text-accent-ink shadow-xs'
                        : 'text-ink-secondary hover:bg-elevated hover:text-ink'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isActive
                            ? 'bg-accent-ink'
                            : STATUS_DOT_CLASSES[tab.value]
                        }`}
                      />
                      <span>{tab.label}</span>
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                        isActive
                          ? 'bg-black/20 text-accent-ink'
                          : 'bg-elevated text-ink-secondary'
                      }`}
                    >
                      {statusCounts[tab.value]}
                    </span>
                  </button>
                );
              })}
            </nav>

            <nav
              aria-label={t.library.formatSectionTitle}
              className="space-y-1.5 rounded-2xl border border-line bg-surface p-3 shadow-xs"
            >
              <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
                {t.library.formatSectionTitle}
              </p>
              {typeFilters.map((format) => {
                const isActive = typeFilter === format.value;
                return (
                  <button
                    key={format.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setTypeFilter(format.value)}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                      isActive
                        ? 'border border-line-strong bg-elevated font-semibold text-ink'
                        : 'border border-transparent text-ink-secondary hover:bg-elevated/65 hover:text-ink'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${FORMAT_DOT_CLASSES[format.value]}`}
                      />
                      <span>{format.label}</span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                      {format.count}
                    </span>
                  </button>
                );
              })}
            </nav>

            <div className="space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-xs">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
                {t.library.quickSummaryTitle}
              </p>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-line bg-elevated/55 p-2.5">
                  <p className="text-[10px] text-ink-muted">
                    {t.library.episodesAccumulated}
                  </p>
                  <p className="mt-1 font-mono text-base font-bold tabular-nums text-ink">
                    {statsSummary.totalEpisodesWatched.toLocaleString(
                      intlLocale,
                    )}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-elevated/55 p-2.5">
                  <p className="text-[10px] text-ink-muted">
                    {t.library.averageScoreLabel}
                  </p>
                  <p className="mt-1 font-mono text-base font-bold tabular-nums text-gold">
                    {statsSummary.averageScore !== null
                      ? `★ ${statsSummary.averageScore.toFixed(1)}`
                      : '—'}
                  </p>
                </div>
              </div>

              <div className="flex h-2 w-full overflow-hidden rounded-full bg-elevated">
                {hasAnyEntries ? (
                  <>
                    {typeCounts.movie > 0 ? (
                      <div
                        className="bg-format-movie transition-all"
                        style={{
                          width: `${(typeCounts.movie / totalForFormatBar) * 100}%`,
                        }}
                      />
                    ) : null}
                    {typeCounts.tv > 0 ? (
                      <div
                        className="bg-format-tv transition-all"
                        style={{
                          width: `${(typeCounts.tv / totalForFormatBar) * 100}%`,
                        }}
                      />
                    ) : null}
                    {typeCounts.anime > 0 ? (
                      <div
                        className="bg-format-anime transition-all"
                        style={{
                          width: `${(typeCounts.anime / totalForFormatBar) * 100}%`,
                        }}
                      />
                    ) : null}
                  </>
                ) : null}
              </div>

              <button
                type="button"
                disabled={isSigningOut}
                onClick={() => void handleSignOut()}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-xs font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink disabled:opacity-60"
              >
                {isSigningOut ? t.library.signingOut : t.library.signOut}
              </button>
            </div>
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface p-3 lg:hidden">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href={`/u/${profileUser.username}`}
                className="rounded-xl border border-line bg-elevated px-3 py-1.5 text-xs font-medium text-ink"
              >
                {t.library.publicProfile}
              </Link>
              <button
                type="button"
                onClick={() => void handleCopyPublicUrl()}
                className="rounded-xl border border-line bg-elevated px-3 py-1.5 text-xs font-medium text-ink-secondary"
              >
                {copiedProfileLink ? t.library.copied : t.library.copyLink}
              </button>
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(true)}
                className="rounded-xl border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink-secondary"
              >
                {t.library.editProfile}
              </button>
            </div>

            <button
              type="button"
              disabled={isSigningOut}
              onClick={() => void handleSignOut()}
              className="rounded-xl border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink-secondary"
            >
              {isSigningOut ? t.library.signingOut : t.library.signOut}
            </button>
          </div>

          <MediaSearchBar
            inputRef={searchInputRef}
            existingMediaKeys={knownMediaKeys}
            addingKeys={addingKeys}
            onAddMedia={handleAddMedia}
          />

          <section className="space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-xs sm:p-4">
              <div
                role="tablist"
                aria-label={t.library.statusSectionTitle}
                className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden"
              >
                {statusTabs.map((tab) => {
                  const isActive = statusFilter === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setStatusFilter(tab.value)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                        isActive
                          ? 'bg-accent text-accent-ink'
                          : 'bg-elevated text-ink-secondary hover:text-ink'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                          isActive
                            ? 'bg-black/20 text-accent-ink'
                            : 'bg-surface text-ink-muted'
                        }`}
                      >
                        {statusCounts[tab.value]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <input
                    ref={localFilterInputRef}
                    type="search"
                    value={localQuery}
                    onChange={(event) => setLocalQuery(event.target.value)}
                    placeholder={t.library.filterPlaceholder}
                    aria-label={t.library.filterAria}
                    className="h-9 w-full rounded-xl border border-line bg-canvas px-3.5 text-xs text-ink placeholder:text-ink-muted transition focus:border-accent focus:outline-none sm:w-60"
                  />

                  <select
                    aria-label={t.library.typeFilterAria}
                    value={typeFilter}
                    onChange={(event) =>
                      setTypeFilter(event.target.value as TypeFilter)
                    }
                    className="h-9 rounded-xl border border-line bg-canvas px-3 text-xs text-ink transition focus:border-accent focus:outline-none lg:hidden"
                  >
                    {typeFilters.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label} ({option.count})
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={t.library.sortAria}
                    value={sortOption}
                    onChange={(event) =>
                      setSortOption(event.target.value as SortOption)
                    }
                    className="h-9 rounded-xl border border-line bg-canvas px-3 text-xs text-ink transition focus:border-accent focus:outline-none"
                  >
                    {sortOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>

                  {isLoadingFilter ? (
                    <span
                      role="status"
                      aria-live="polite"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-accent/30 bg-accent-soft px-2.5 py-1 text-[11px] font-medium text-accent"
                    >
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                      {t.library.updating}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden font-mono text-xs tabular-nums text-ink-muted sm:inline">
                    {visibleEntries.length} {t.library.showingCountLabel}
                  </span>

                  <div
                    role="group"
                    aria-label={t.common.views.label}
                    className="inline-flex h-9 items-center rounded-xl border border-line bg-elevated/80 p-0.5 text-xs font-semibold"
                  >
                    <button
                      type="button"
                      aria-pressed={viewMode === 'gallery'}
                      onClick={() => handleViewModeChange('gallery')}
                      className={`inline-flex h-full items-center gap-1.5 rounded-[9px] px-2.5 transition ${
                        viewMode === 'gallery'
                          ? 'bg-surface text-ink shadow-xs'
                          : 'text-ink-secondary hover:text-ink'
                      }`}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        fill="none"
                        className="h-3.5 w-3.5"
                      >
                        <rect
                          x="2"
                          y="2"
                          width="5"
                          height="5"
                          rx="1"
                          stroke="currentColor"
                          strokeWidth="1.4"
                        />
                        <rect
                          x="9"
                          y="2"
                          width="5"
                          height="5"
                          rx="1"
                          stroke="currentColor"
                          strokeWidth="1.4"
                        />
                        <rect
                          x="2"
                          y="9"
                          width="5"
                          height="5"
                          rx="1"
                          stroke="currentColor"
                          strokeWidth="1.4"
                        />
                        <rect
                          x="9"
                          y="9"
                          width="5"
                          height="5"
                          rx="1"
                          stroke="currentColor"
                          strokeWidth="1.4"
                        />
                      </svg>
                      <span>{t.common.views.gallery}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={viewMode === 'compact'}
                      onClick={() => handleViewModeChange('compact')}
                      className={`inline-flex h-full items-center gap-1.5 rounded-[9px] px-2.5 transition ${
                        viewMode === 'compact'
                          ? 'bg-surface text-ink shadow-xs'
                          : 'text-ink-secondary hover:text-ink'
                      }`}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        fill="none"
                        className="h-3.5 w-3.5"
                      >
                        <path
                          d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span>{t.common.views.compact}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {isLoadingFilter && visibleEntries.length === 0 ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="aspect-[2/3] animate-pulse rounded-2xl border border-line bg-surface"
                  />
                ))}
              </div>
            ) : visibleEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line-strong bg-surface/60 px-6 py-20 text-center">
                <p className="font-display text-base font-bold text-ink">
                  {!hasAnyEntries
                    ? t.library.empty.libraryTitle
                    : t.library.empty.filteredTitle}
                </p>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-ink-secondary">
                  {!hasAnyEntries
                    ? t.library.empty.libraryHint
                    : t.library.empty.filteredHint}
                </p>
              </div>
            ) : (
              <div
                className={
                  isLoadingFilter
                    ? 'opacity-60 transition-opacity duration-150'
                    : 'transition-opacity duration-150'
                }
              >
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
                      onUpdate={handleUpdateEntry}
                      onOpenDetail={(clicked) => setSelectedEntryId(clicked.id)}
                    />
                  )}
                />
              </div>
            )}
          </section>
        </main>
      </div>

      <EntryDetailModal
        entry={selectedEntry}
        onClose={() => setSelectedEntryId(null)}
        onSave={handleUpdateEntry}
        onDelete={handleDeleteEntry}
      />

      <ProfileSettingsModal
        isOpen={isProfileModalOpen}
        user={profileUser}
        onClose={() => setIsProfileModalOpen(false)}
        onUpdated={handleProfileUpdated}
      />

      {toastSuccess ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-status-completed/40 bg-surface/95 px-4 py-3 text-sm text-status-completed shadow-lg backdrop-blur"
        >
          <span className="flex-1 text-xs font-medium leading-relaxed">
            {toastSuccess}
          </span>
          <button
            type="button"
            onClick={() => setToastSuccess(null)}
            aria-label={t.common.closeNotification}
            className="rounded-lg px-1.5 py-0.5 text-xs text-ink-secondary hover:bg-elevated hover:text-ink"
          >
            ✕
          </button>
        </div>
      ) : null}

      {toastError ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-status-dropped/40 bg-surface/95 px-4 py-3 text-sm text-status-dropped shadow-lg backdrop-blur"
        >
          <span className="flex-1 text-xs font-medium leading-relaxed">
            {toastError}
          </span>
          <button
            type="button"
            onClick={() => setToastError(null)}
            aria-label={t.common.closeNotification}
            className="rounded-lg px-1.5 py-0.5 text-xs text-ink-secondary hover:bg-elevated hover:text-ink"
          >
            ✕
          </button>
        </div>
      ) : null}
    </div>
  );
}
