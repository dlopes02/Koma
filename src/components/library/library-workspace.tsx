'use client';

import { AnimatePresence, motion } from 'framer-motion';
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
import { AccountMenu } from '@/components/shared/account-menu';
import { KomaLogo } from '@/components/shared/koma-logo';
import {
  EmptyStateArt,
  SPRING_MODAL,
  SlidingTabPill,
} from '@/components/shared/motion-primitives';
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
import {
  buildMediaKey,
  MediaSearchBar,
  SpotlightSearchTrigger,
} from './media-search-bar';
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
  hasPassword?: boolean;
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
  all: 'bg-accent-bright',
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

function ToolbarSelectChevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
    >
      <path
        d="M4.5 6.25L8 9.75l3.5-3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LibraryWorkspace({
  user,
  hasPassword = true,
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
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [isMobileFilterSheetOpen, setIsMobileFilterSheetOpen] = useState(false);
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
    const params = new URLSearchParams(window.location.search);
    if (params.get('settings') !== '1') {
      return;
    }

    params.delete('settings');
    const remaining = params.toString();
    const nextUrl = `${window.location.pathname}${remaining ? `?${remaining}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);

    const frameId = window.requestAnimationFrame(() => {
      setIsProfileModalOpen(true);
    });
    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (
        selectedEntryId !== null ||
        isProfileModalOpen ||
        isMobileFilterSheetOpen
      ) {
        return;
      }

      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault();
        setIsSpotlightOpen((prev) => !prev);
        return;
      }

      if (isSpotlightOpen) {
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
  }, [
    isMobileFilterSheetOpen,
    isProfileModalOpen,
    isSpotlightOpen,
    selectedEntryId,
  ]);

  useEffect(() => {
    if (!isMobileFilterSheetOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMobileFilterSheetOpen(false);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileFilterSheetOpen]);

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

  function handleFocusSearchMobile() {
    setIsSpotlightOpen(true);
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
  const hasAvatarImage =
    Boolean(profileUser.avatarUrl) && failedAvatarUrl !== profileUser.avatarUrl;
  const activeMobileFiltersCount =
    (typeFilter !== 'all' ? 1 : 0) +
    (sortOption !== 'updated_desc' ? 1 : 0) +
    (viewMode !== 'gallery' ? 1 : 0);

  return (
    <div className="flex min-h-screen w-full min-w-0 flex-1 flex-col overflow-x-clip bg-canvas pb-[calc(5.5rem+env(safe-area-inset-bottom))] text-ink lg:pb-12">
      {/* Unified Sticky Command Header */}
      <header className="velvet-glass sticky top-0 z-30 border-b border-line">
        <div className="mx-auto flex h-14 w-full max-w-[1920px] items-center justify-between gap-3 px-3 sm:px-6 lg:h-16 lg:px-8">
          <div className="flex min-w-0 shrink-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Koma"
              className="group inline-flex h-9 shrink-0 items-center"
            >
              <span className="inline-flex sm:hidden">
                <KomaLogo variant="full" size="sm" />
              </span>
              <span className="hidden sm:inline-flex">
                <KomaLogo variant="full" size="md" />
              </span>
            </Link>
            <span className="hidden h-6 items-center rounded-full border border-line bg-surface px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-secondary sm:inline-flex">
              {t.library.workspaceBadge}
            </span>
          </div>

          {/* Desktop Center-Left Spotlight Trigger (zero duplicate profile links) */}
          <div className="hidden min-w-0 flex-1 items-center justify-start pl-4 lg:flex">
            <div className="w-full max-w-xl">
              <SpotlightSearchTrigger
                onClick={() => setIsSpotlightOpen(true)}
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeLocaleControls compact />
            <AccountMenu
              user={profileUser}
              currentRoute="library"
              onOpenSettings={() => setIsProfileModalOpen(true)}
              onSignOut={handleSignOut}
            />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full min-w-0 max-w-[1920px] flex-1">
        {/* Desktop Refined Editorial Sidebar (256px) */}
        <aside className="hidden w-[256px] shrink-0 border-r border-line bg-surface/95 lg:block dark:bg-canvas">
          <div className="sticky top-16 flex h-[calc(100vh-4rem)] flex-col justify-between overflow-y-auto px-4 py-5">
            <div className="space-y-6">
              {/* Clean User Card with Iconic Actions */}
              <div className="velvet-surface space-y-3 rounded-2xl p-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  {hasAvatarImage && profileUser.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profileUser.avatarUrl}
                      alt={profileUser.name}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedAvatarUrl(profileUser.avatarUrl)}
                      className="h-11 w-11 shrink-0 rounded-xl border border-line-strong object-cover shadow-xs"
                    />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent/35 bg-accent-soft font-display text-sm font-bold text-accent-bright">
                      {initials}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-bold text-ink">
                      {profileUser.name}
                    </p>
                    <p className="truncate font-mono text-[11px] text-ink-muted">
                      @{profileUser.username}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <Link
                      href={`/u/${profileUser.username}`}
                      aria-label={t.library.publicProfile}
                      title={t.library.publicProfile}
                      className="inline-flex h-8 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-surface px-2 text-[11px] font-semibold text-ink shadow-xs transition hover:border-accent-bright/60 hover:bg-elevated hover:text-accent-bright dark:bg-elevated/80"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        fill="none"
                        className="h-3.5 w-3.5 shrink-0"
                      >
                        <path
                          d="M6.5 3.5H3.75A1.25 1.25 0 0 0 2.5 4.75v7.5A1.25 1.25 0 0 0 3.75 13.5h7.5a1.25 1.25 0 0 0 1.25-1.25V9.5M9.5 2.5h4v4M13.25 2.75L7 9"
                          stroke="currentColor"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span className="truncate">{t.library.publicProfile}</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => void handleCopyPublicUrl()}
                      aria-label={t.library.copyLinkAria}
                      title={
                        copiedProfileLink ? t.library.copied : t.library.copyLink
                      }
                      className={`inline-flex h-8 min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 text-[11px] font-semibold transition ${
                        copiedProfileLink
                          ? 'border-status-completed/55 bg-status-completed-soft text-status-completed'
                          : 'border-line-strong bg-surface text-ink shadow-xs hover:border-accent-bright/60 hover:bg-elevated dark:bg-elevated/80'
                      }`}
                    >
                      {copiedProfileLink ? (
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 16 16"
                          fill="none"
                          className="h-3.5 w-3.5 shrink-0"
                        >
                          <path
                            d="M3.5 8.5l3 3 6-6.5"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : (
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 16 16"
                          fill="none"
                          className="h-3.5 w-3.5 shrink-0"
                        >
                          <rect
                            x="5.5"
                            y="5.5"
                            width="7.5"
                            height="7.5"
                            rx="1.5"
                            stroke="currentColor"
                            strokeWidth="1.4"
                          />
                          <path
                            d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"
                            stroke="currentColor"
                            strokeWidth="1.4"
                          />
                        </svg>
                      )}
                      <span className="truncate">
                        {copiedProfileLink
                          ? t.library.copied
                          : t.library.copyLink}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsProfileModalOpen(true)}
                    aria-label={t.library.accountSettings}
                    title={t.library.accountSettings}
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-surface px-2.5 text-[11px] font-semibold text-ink shadow-xs transition hover:border-accent-bright/60 hover:bg-elevated dark:bg-elevated/80"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      fill="none"
                      className="h-3.5 w-3.5 shrink-0"
                    >
                      <circle
                        cx="8"
                        cy="8"
                        r="2.2"
                        stroke="currentColor"
                        strokeWidth="1.4"
                      />
                      <path
                        d="M8 2.4v1.3M8 12.3v1.3M13.6 8h-1.3M3.7 8H2.4M11.9 4.1l-.9.9M5 11l-.9.9M11.9 11.9l-.9-.9M5 5l-.9-.9"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="truncate">{t.library.accountSettings}</span>
                  </button>
                </div>
              </div>

              {/* Status Navigation with SlidingTabPill */}
              <nav
                aria-label={t.library.statusSectionTitle}
                className="space-y-1"
              >
                <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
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
                      className={`relative flex h-9 w-full items-center justify-between rounded-xl px-2.5 text-xs font-medium leading-none transition ${
                        isActive
                          ? 'font-semibold text-accent-ink'
                          : 'text-ink-secondary hover:bg-surface hover:text-ink'
                      }`}
                    >
                      {isActive ? (
                        <SlidingTabPill
                          layoutId="library-sidebar-status-pill"
                          className="absolute inset-0 rounded-xl bg-accent shadow-xs"
                        />
                      ) : null}
                      <span className="relative z-10 inline-flex items-center gap-2.5 truncate">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            isActive
                              ? 'bg-accent-ink'
                              : STATUS_DOT_CLASSES[tab.value]
                          }`}
                        />
                        <span className="truncate">{tab.label}</span>
                      </span>
                      <span
                        className={`relative z-10 font-mono text-[11px] tabular-nums ${
                          isActive
                            ? 'font-bold text-accent-ink/90'
                            : 'text-ink-muted'
                        }`}
                      >
                        {statusCounts[tab.value]}
                      </span>
                    </button>
                  );
                })}
              </nav>

              {/* Format Navigation */}
              <nav
                aria-label={t.library.formatSectionTitle}
                className="space-y-1"
              >
                <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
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
                      className={`relative flex h-9 w-full items-center justify-between rounded-xl px-2.5 text-xs font-medium leading-none transition ${
                        isActive
                          ? 'bg-surface font-semibold text-ink ring-1 ring-line-strong'
                          : 'text-ink-secondary hover:bg-surface/70 hover:text-ink'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 truncate">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${FORMAT_DOT_CLASSES[format.value]}`}
                        />
                        <span className="truncate">{format.label}</span>
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                        {format.count}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Compact Summary + Discrete Sign-Out Footer */}
            <div className="mt-6 space-y-3 border-t border-line pt-4">
              <div className="grid grid-cols-2 gap-2">
                <div className="velvet-surface rounded-xl px-2.5 py-2">
                  <p className="truncate text-[10px] text-ink-muted">
                    {t.library.episodesAccumulated}
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold tabular-nums text-ink">
                    {statsSummary.totalEpisodesWatched.toLocaleString(
                      intlLocale,
                    )}
                  </p>
                </div>
                <div className="velvet-surface rounded-xl px-2.5 py-2">
                  <p className="truncate text-[10px] text-ink-muted">
                    {t.library.averageScoreLabel}
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold tabular-nums text-gold">
                    {statsSummary.averageScore !== null
                      ? `★ ${statsSummary.averageScore.toFixed(1)}`
                      : '—'}
                  </p>
                </div>
              </div>

              <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-subtle">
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
                className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-status-dropped/35 bg-status-dropped-soft/35 px-2.5 text-xs font-semibold text-status-dropped transition hover:border-status-dropped/70 hover:bg-status-dropped hover:text-white disabled:opacity-60"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-3.5 w-3.5 shrink-0"
                >
                  <path
                    d="M8 4H5.2A1.2 1.2 0 0 0 4 5.2v9.6A1.2 1.2 0 0 0 5.2 16H8M13 13.5L16.5 10 13 6.5M16 10H8"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>
                  {isSigningOut ? t.library.signingOut : t.library.signOut}
                </span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <main className="flex min-w-0 w-full flex-1 flex-col gap-4 px-4 pt-4 sm:px-6 lg:gap-5 lg:px-8 lg:pt-6">
          {/* Mobile Spotlight Search Trigger */}
          <div className="lg:hidden">
            <SpotlightSearchTrigger onClick={() => setIsSpotlightOpen(true)} />
          </div>

          {/* Mobile Compact Summary & Share Strip */}
          <div className="velvet-surface flex min-w-0 items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 lg:hidden">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="inline-flex min-w-0 items-baseline gap-1.5">
                <span className="text-ink-muted">
                  {t.library.episodesAccumulated}
                </span>
                <span className="font-mono font-bold tabular-nums text-ink">
                  {statsSummary.totalEpisodesWatched.toLocaleString(intlLocale)}
                </span>
              </span>
              <span className="inline-flex min-w-0 items-baseline gap-1.5">
                <span className="text-ink-muted">
                  {t.library.averageScoreLabel}
                </span>
                <span className="font-mono font-bold tabular-nums text-gold">
                  {statsSummary.averageScore !== null
                    ? `★ ${statsSummary.averageScore.toFixed(1)}`
                    : '—'}
                </span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyPublicUrl()}
              aria-label={t.library.copyLinkAria}
              className={`inline-flex h-8 shrink-0 items-center justify-center rounded-xl border px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap transition ${
                copiedProfileLink
                  ? 'border-status-completed/55 bg-status-completed-soft text-status-completed'
                  : 'border-line-strong bg-surface text-ink shadow-xs hover:border-accent-bright/70 hover:bg-elevated dark:bg-canvas'
              }`}
            >
              {copiedProfileLink ? t.library.copied : t.library.copyLink}
            </button>
          </div>

          <section className="min-w-0 space-y-4">
            {/* Mobile Horizontal Scrollable Status Strip with SlidingTabPill */}
            <div
              role="tablist"
              aria-label={t.library.statusSectionTitle}
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:hidden"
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
                    className={`relative inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold leading-none whitespace-nowrap transition ${
                      isActive
                        ? 'text-accent-ink'
                        : 'border border-line-strong bg-surface text-ink-secondary shadow-xs hover:text-ink dark:border-line'
                    }`}
                  >
                    {isActive ? (
                      <SlidingTabPill
                        layoutId="library-mobile-status-pill"
                        className="absolute inset-0 rounded-xl bg-accent shadow-xs"
                      />
                    ) : null}
                    <span
                      className={`relative z-10 h-1.5 w-1.5 shrink-0 rounded-full ${
                        isActive
                          ? 'bg-accent-ink'
                          : STATUS_DOT_CLASSES[tab.value]
                      }`}
                    />
                    <span className="relative z-10">{tab.label}</span>
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                        isActive
                          ? 'bg-black/20 text-accent-ink'
                          : 'bg-elevated text-ink-muted'
                      }`}
                    >
                      {statusCounts[tab.value]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Single Floating Toolbar above the Grid */}
            <div className="velvet-surface flex min-w-0 flex-col gap-3 rounded-2xl px-3.5 py-3 lg:flex-row lg:items-center lg:justify-between lg:px-4">
              <div className="flex min-w-0 items-center justify-between gap-2 sm:gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-5 w-1 shrink-0 rounded-full bg-accent"
                  />
                  <h1 className="truncate font-display text-base font-extrabold tracking-tight text-ink sm:text-lg">
                    {t.library.sectionTitle}
                  </h1>
                  <span className="inline-flex h-6 shrink-0 items-center rounded-lg border border-line bg-elevated/70 px-2 font-mono text-xs font-semibold tabular-nums text-ink-secondary">
                    {visibleEntries.length}
                  </span>
                </div>

                {isLoadingFilter ? (
                  <span
                    role="status"
                    aria-live="polite"
                    className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg border border-accent/35 bg-accent-soft px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap text-accent-bright"
                  >
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-bright" />
                    {t.library.updating}
                  </span>
                ) : null}
              </div>

              {/* Mobile: Local filter + Tactile Filters Bottom-Sheet trigger */}
              <div className="flex min-w-0 items-center gap-2 lg:hidden">
                <div className="relative min-w-0 flex-1">
                  <input
                    type="text"
                    inputMode="search"
                    enterKeyHint="search"
                    value={localQuery}
                    onChange={(event) => setLocalQuery(event.target.value)}
                    placeholder={t.library.filterPlaceholder}
                    aria-label={t.library.filterAria}
                    className={`h-9 w-full min-w-0 rounded-xl border border-line-strong bg-surface pl-3 text-xs text-ink shadow-xs placeholder:text-ink-muted transition focus:border-accent-bright focus:outline-none dark:bg-canvas ${
                      localQuery.length > 0 ? 'pr-8' : 'pr-3'
                    }`}
                  />
                  {localQuery.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setLocalQuery('')}
                      aria-label={t.library.search.closeSearch}
                      className="absolute right-1.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted transition hover:bg-elevated hover:text-ink"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        fill="none"
                        className="h-3 w-3"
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
                  onClick={() => setIsMobileFilterSheetOpen(true)}
                  className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold leading-none whitespace-nowrap transition ${
                    activeMobileFiltersCount > 0
                      ? 'border-accent/55 bg-accent-soft text-accent-bright'
                      : 'border-line-strong bg-surface text-ink shadow-xs hover:border-accent-bright/70 hover:bg-elevated dark:bg-canvas'
                  }`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="h-3.5 w-3.5 shrink-0"
                  >
                    <path
                      d="M2.5 4h11M4.5 8h7M6.5 12h3"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>{t.library.filtersButton}</span>
                  {activeMobileFiltersCount > 0 ? (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-bold text-accent-ink">
                      {activeMobileFiltersCount}
                    </span>
                  ) : null}
                </button>
              </div>

              {/* Desktop: Single compact row with quick filter (/), sort & sliding view toggle */}
              <div className="hidden min-w-0 items-center gap-2 lg:flex">
                <div className="relative min-w-0 w-56">
                  <input
                    ref={localFilterInputRef}
                    type="text"
                    inputMode="search"
                    enterKeyHint="search"
                    value={localQuery}
                    onChange={(event) => setLocalQuery(event.target.value)}
                    placeholder={t.library.filterPlaceholder}
                    aria-label={t.library.filterAria}
                    className="h-9 w-full min-w-0 rounded-xl border border-line-strong bg-surface pl-3 pr-8 text-xs text-ink shadow-xs placeholder:text-ink-muted transition focus:border-accent-bright focus:outline-none dark:bg-canvas"
                  />
                  {localQuery.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setLocalQuery('')}
                      aria-label={t.library.search.closeSearch}
                      className="absolute right-1.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted transition hover:bg-elevated hover:text-ink"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        fill="none"
                        className="h-3 w-3"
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
                      aria-hidden="true"
                      className="pointer-events-none absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-md border border-line bg-elevated font-mono text-[10px] font-semibold text-ink-muted"
                    >
                      /
                    </kbd>
                  )}
                </div>

                <div className="relative min-w-0 shrink-0">
                  <select
                    aria-label={t.library.sortAria}
                    value={sortOption}
                    onChange={(event) =>
                      setSortOption(event.target.value as SortOption)
                    }
                    className="h-9 w-auto appearance-none truncate rounded-xl border border-line-strong bg-surface pl-3 pr-8 text-xs font-medium text-ink shadow-xs transition hover:border-accent-bright/60 focus:border-accent-bright focus:outline-none dark:bg-canvas"
                  >
                    {sortOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ToolbarSelectChevron />
                </div>

                <div
                  role="group"
                  aria-label={t.common.views.label}
                  className="inline-flex h-9 shrink-0 items-center rounded-xl border border-line-strong bg-surface p-0.5 text-xs font-semibold shadow-xs dark:bg-canvas"
                >
                  <button
                    type="button"
                    aria-pressed={viewMode === 'gallery'}
                    onClick={() => handleViewModeChange('gallery')}
                    className={`relative inline-flex h-full shrink-0 items-center justify-center gap-1.5 rounded-[9px] px-2.5 leading-none whitespace-nowrap transition ${
                      viewMode === 'gallery'
                        ? 'text-accent-ink'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {viewMode === 'gallery' ? (
                      <SlidingTabPill
                        layoutId="library-viewmode-pill"
                        className="absolute inset-0 rounded-[9px] bg-accent shadow-xs"
                      />
                    ) : null}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      fill="none"
                      className="relative z-10 h-3.5 w-3.5 shrink-0"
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
                    <span className="relative z-10">
                      {t.common.views.gallery}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === 'compact'}
                    onClick={() => handleViewModeChange('compact')}
                    className={`relative inline-flex h-full shrink-0 items-center justify-center gap-1.5 rounded-[9px] px-2.5 leading-none whitespace-nowrap transition ${
                      viewMode === 'compact'
                        ? 'text-accent-ink'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {viewMode === 'compact' ? (
                      <SlidingTabPill
                        layoutId="library-viewmode-pill"
                        className="absolute inset-0 rounded-[9px] bg-accent shadow-xs"
                      />
                    ) : null}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      fill="none"
                      className="relative z-10 h-3.5 w-3.5 shrink-0"
                    >
                      <path
                        d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="relative z-10">
                      {t.common.views.compact}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {isLoadingFilter && visibleEntries.length === 0 ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="velvet-shimmer aspect-[2/3] rounded-2xl border border-line"
                  />
                ))}
              </div>
            ) : visibleEntries.length === 0 ? (
              <div className="velvet-surface flex flex-col items-center justify-center rounded-3xl border-dashed border-line-strong px-6 py-16 text-center sm:py-20">
                <EmptyStateArt variant="frame" className="h-24 w-24" />
                <p className="mt-4 font-display text-base font-bold text-ink sm:text-lg">
                  {!hasAnyEntries
                    ? t.library.empty.libraryTitle
                    : t.library.empty.filteredTitle}
                </p>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-ink-secondary">
                  {!hasAnyEntries
                    ? t.library.empty.libraryHint
                    : t.library.empty.filteredHint}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsSpotlightOpen(true)}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-xs font-semibold text-accent-ink shadow-xs transition hover:bg-accent-hover"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="none"
                      className="h-4 w-4 shrink-0"
                    >
                      <circle
                        cx="9"
                        cy="9"
                        r="5.5"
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
                    <span>{t.library.empty.ctaSearch}</span>
                  </button>

                  {hasAnyEntries &&
                  (statusFilter !== 'all' ||
                    typeFilter !== 'all' ||
                    localQuery.trim().length > 0) ? (
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('all');
                        setTypeFilter('all');
                        setLocalQuery('');
                      }}
                      className="inline-flex h-10 items-center justify-center rounded-xl border border-line-strong bg-surface px-4 text-xs font-semibold text-ink shadow-xs transition hover:border-accent-bright/60 hover:bg-elevated dark:bg-elevated dark:hover:bg-surface"
                    >
                      {t.library.filtersReset}
                    </button>
                  ) : null}
                </div>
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

      {/* Mobile Filters Bottom Sheet */}
      <AnimatePresence>
        {isMobileFilterSheetOpen ? (
          <motion.div
            key="mobile-filter-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={t.library.filtersSheetTitle}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setIsMobileFilterSheetOpen(false);
              }
            }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-md lg:hidden dark:bg-black/75"
          >
            <motion.div
              key="mobile-filter-sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={SPRING_MODAL}
              className="velvet-surface w-full max-w-lg space-y-5 rounded-t-3xl border-line-strong px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4 text-ink shadow-2xl"
            >
              <div className="mx-auto h-1 w-10 rounded-full bg-line-strong" />

              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-base font-extrabold text-ink">
                  {t.library.filtersSheetTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsMobileFilterSheetOpen(false)}
                  aria-label={t.detailModal.close}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-line-strong bg-surface text-ink shadow-xs transition hover:border-accent-bright/60 hover:bg-elevated dark:bg-elevated"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="h-3.5 w-3.5"
                  >
                    <path
                      d="M4 4l8 8M12 4l-8 8"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>

              {/* Format selection */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t.library.formatSectionTitle}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {typeFilters.map((format) => {
                    const isActive = typeFilter === format.value;
                    return (
                      <button
                        key={format.value}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setTypeFilter(format.value)}
                        className={`flex h-10 items-center justify-between rounded-xl border px-3 text-xs font-semibold transition ${
                          isActive
                            ? 'border-accent bg-accent text-accent-ink'
                            : 'border-line-strong bg-surface text-ink shadow-xs dark:bg-canvas'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 truncate">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              isActive
                                ? 'bg-accent-ink'
                                : FORMAT_DOT_CLASSES[format.value]
                            }`}
                          />
                          <span className="truncate">{format.label}</span>
                        </span>
                        <span className="font-mono text-[11px] tabular-nums opacity-80">
                          {format.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sort selection */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t.library.sortAria}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {sortOptions.map((option) => {
                    const isActive = sortOption === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setSortOption(option.value)}
                        className={`inline-flex h-10 items-center justify-center rounded-xl border px-2 text-xs font-semibold leading-none transition ${
                          isActive
                            ? 'border-accent bg-accent text-accent-ink'
                            : 'border-line-strong bg-surface text-ink shadow-xs dark:bg-canvas'
                        }`}
                      >
                        <span className="truncate">{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* View Mode selection */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t.common.views.label}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={viewMode === 'gallery'}
                    onClick={() => handleViewModeChange('gallery')}
                    className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition ${
                      viewMode === 'gallery'
                        ? 'border-accent bg-accent text-accent-ink'
                        : 'border-line-strong bg-canvas text-ink'
                    }`}
                  >
                    {t.common.views.gallery}
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === 'compact'}
                    onClick={() => handleViewModeChange('compact')}
                    className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition ${
                      viewMode === 'compact'
                        ? 'border-accent bg-accent text-accent-ink'
                        : 'border-line-strong bg-canvas text-ink'
                    }`}
                  >
                    {t.common.views.compact}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setTypeFilter('all');
                    setSortOption('updated_desc');
                    handleViewModeChange('gallery');
                  }}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-line-strong bg-surface text-xs font-semibold text-ink shadow-xs transition hover:border-accent-bright/60 hover:bg-elevated dark:bg-elevated"
                >
                  {t.library.filtersReset}
                </button>
                <button
                  type="button"
                  onClick={() => setIsMobileFilterSheetOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-accent text-xs font-semibold text-accent-ink"
                >
                  {t.library.filtersApply}
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label={t.library.mobileNav.ariaLabel}
        className="velvet-glass fixed inset-x-0 bottom-0 z-30 border-t border-line pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-4 px-2">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-accent-bright"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="h-5 w-5"
            >
              <rect
                x="3"
                y="3"
                width="6"
                height="6"
                rx="1.5"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <rect
                x="11"
                y="3"
                width="6"
                height="6"
                rx="1.5"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <rect
                x="3"
                y="11"
                width="6"
                height="6"
                rx="1.5"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <rect
                x="11"
                y="11"
                width="6"
                height="6"
                rx="1.5"
                stroke="currentColor"
                strokeWidth="1.6"
              />
            </svg>
            <span className="leading-none">{t.library.mobileNav.library}</span>
          </button>

          <button
            type="button"
            onClick={handleFocusSearchMobile}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-ink-secondary transition hover:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="h-5 w-5"
            >
              <circle
                cx="9"
                cy="9"
                r="5.5"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M13.5 13.5L17 17"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span className="leading-none">{t.library.mobileNav.search}</span>
          </button>

          <Link
            href={`/u/${profileUser.username}`}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-ink-secondary transition hover:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="h-5 w-5"
            >
              <circle
                cx="10"
                cy="7"
                r="3.25"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M4 16.5c1.1-2.6 3.2-3.8 6-3.8s4.9 1.2 6 3.8"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span className="leading-none">{t.library.mobileNav.profile}</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsProfileModalOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-ink-secondary transition hover:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="h-5 w-5"
            >
              <circle
                cx="10"
                cy="10"
                r="2.75"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M10 3.2v1.6M10 15.2v1.6M16.8 10h-1.6M4.8 10H3.2M14.8 5.2l-1.1 1.1M6.3 13.7l-1.1 1.1M14.8 14.8l-1.1-1.1M6.3 6.3L5.2 5.2"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span className="leading-none">{t.library.mobileNav.account}</span>
          </button>
        </div>
      </nav>

      {/* Global Spotlight Search Modal */}
      <MediaSearchBar
        hideTrigger
        isOpen={isSpotlightOpen}
        onOpenChange={setIsSpotlightOpen}
        existingMediaKeys={knownMediaKeys}
        addingKeys={addingKeys}
        onAddMedia={handleAddMedia}
      />

      <EntryDetailModal
        entry={selectedEntry}
        onClose={() => setSelectedEntryId(null)}
        onSave={handleUpdateEntry}
        onDelete={handleDeleteEntry}
      />

      <ProfileSettingsModal
        isOpen={isProfileModalOpen}
        user={profileUser}
        hasPassword={hasPassword}
        onClose={() => setIsProfileModalOpen(false)}
        onUpdated={handleProfileUpdated}
      />

      {toastSuccess ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-status-completed/40 bg-surface/95 px-4 py-3 text-sm text-status-completed shadow-lg backdrop-blur sm:left-auto lg:bottom-5"
        >
          <span className="min-w-0 flex-1 break-words text-xs font-medium leading-relaxed">
            {toastSuccess}
          </span>
          <button
            type="button"
            onClick={() => setToastSuccess(null)}
            aria-label={t.common.closeNotification}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs text-ink-secondary hover:bg-elevated hover:text-ink"
          >
            ✕
          </button>
        </div>
      ) : null}

      {toastError ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-status-dropped/40 bg-surface/95 px-4 py-3 text-sm text-status-dropped shadow-lg backdrop-blur sm:left-auto lg:bottom-5"
        >
          <span className="min-w-0 flex-1 break-words text-xs font-medium leading-relaxed">
            {toastError}
          </span>
          <button
            type="button"
            onClick={() => setToastError(null)}
            aria-label={t.common.closeNotification}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs text-ink-secondary hover:bg-elevated hover:text-ink"
          >
            ✕
          </button>
        </div>
      ) : null}
    </div>
  );
}
