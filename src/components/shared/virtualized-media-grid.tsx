'use client';

import { useWindowVirtualizer } from '@tanstack/react-virtual';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useI18n } from '@/components/providers/preferences-provider';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type MediaGridViewMode = 'gallery' | 'compact';

interface VirtualizedMediaGridProps<T> {
  items: readonly T[];
  getItemKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  viewMode?: MediaGridViewMode;
  estimateRowHeight?: number;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  onLoadMore?: () => void;
}

function resolveColumnsForWidth(
  width: number,
  viewMode: MediaGridViewMode,
): number {
  if (viewMode === 'gallery') {
    if (width >= 1680) {
      return 6;
    }
    if (width >= 1360) {
      return 5;
    }
    if (width >= 1040) {
      return 4;
    }
    if (width >= 740) {
      return 3;
    }
    return 2;
  }

  if (width >= 1520) {
    return 4;
  }
  if (width >= 1120) {
    return 3;
  }
  if (width >= 640) {
    return 2;
  }
  return 1;
}

export function VirtualizedMediaGrid<T>({
  items,
  getItemKey,
  renderItem,
  viewMode = 'gallery',
  estimateRowHeight,
  hasNextPage = false,
  isFetchingNextPage = false,
  onLoadMore,
}: VirtualizedMediaGridProps<T>) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [columns, setColumns] = useState<number>(() =>
    viewMode === 'gallery' ? 4 : 3,
  );
  const [scrollMargin, setScrollMargin] = useState<number>(0);

  const effectiveRowEstimate =
    estimateRowHeight ?? (viewMode === 'gallery' ? 336 : 104);

  useIsomorphicLayoutEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    const measure = () => {
      const rect = element.getBoundingClientRect();
      const measuredWidth = rect.width || window.innerWidth;
      const nextColumns = resolveColumnsForWidth(measuredWidth, viewMode);
      const nextScrollMargin = Math.round(rect.top + window.scrollY);
      setColumns((prev) => (prev === nextColumns ? prev : nextColumns));
      setScrollMargin((prev) =>
        prev === nextScrollMargin ? prev : nextScrollMargin,
      );
    };

    measure();

    const observer = new ResizeObserver(() => {
      measure();
    });

    const observedElements = new Set<Element>([element]);
    if (element.parentElement) {
      observedElements.add(element.parentElement);
    }
    const mainElement = element.closest('main');
    if (mainElement) {
      observedElements.add(mainElement);
    }

    for (const target of observedElements) {
      observer.observe(target);
    }

    window.addEventListener('resize', measure, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [viewMode]);

  const rows = useMemo(() => {
    const grouped: T[][] = [];
    const safeCols = Math.max(1, columns);
    for (let index = 0; index < items.length; index += safeCols) {
      grouped.push(items.slice(index, index + safeCols));
    }
    return grouped;
  }, [items, columns]);

  // Row heights are cached per layout, so a change of view or column count
  // never reuses stale sizes. Do not call `virtualizer.measure()` here: it
  // forgets mounted rows too, and they are not measured again until they
  // resize, which leaves them overlapping at the estimated height.
  const getRowKey = useCallback(
    (index: number) => `${viewMode}:${Math.max(1, columns)}:${index}`,
    [columns, viewMode],
  );

  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => effectiveRowEstimate,
    getItemKey: getRowKey,
    overscan: 4,
    scrollMargin,
  });

  const virtualRows = virtualizer.getVirtualItems();
  const lastVirtualRowIndex =
    virtualRows.length > 0
      ? virtualRows[virtualRows.length - 1]?.index
      : undefined;

  useEffect(() => {
    if (
      !hasNextPage ||
      isFetchingNextPage ||
      !onLoadMore ||
      lastVirtualRowIndex === undefined
    ) {
      return;
    }

    if (lastVirtualRowIndex >= rows.length - 2) {
      onLoadMore();
    }
  }, [
    hasNextPage,
    isFetchingNextPage,
    lastVirtualRowIndex,
    onLoadMore,
    rows.length,
  ]);

  const safeColumns = Math.max(1, columns);

  return (
    <div ref={containerRef} className="min-w-0 w-full">
      <div
        className="relative min-w-0 w-full"
        style={{
          height: `${virtualizer.getTotalSize()}px`,
        }}
      >
        {virtualRows.map((virtualRow) => {
          const rowItems = rows[virtualRow.index];
          if (!rowItems) {
            return null;
          }

          return (
            <div
              key={getRowKey(virtualRow.index)}
              data-index={virtualRow.index}
              ref={virtualizer.measureElement}
              className="absolute left-0 top-0 min-w-0 w-full pb-4"
              style={{
                transform: `translateY(${virtualRow.start - virtualizer.options.scrollMargin}px)`,
              }}
            >
              <div
                className="grid min-w-0 w-full gap-3 sm:gap-4"
                style={{
                  gridTemplateColumns: `repeat(${safeColumns}, minmax(0, 1fr))`,
                }}
              >
                {rowItems.map((item) => (
                  <div key={getItemKey(item)} className="min-w-0">
                    {renderItem(item)}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {hasNextPage ? (
        <div className="mt-4 flex items-center justify-center py-3">
          {isFetchingNextPage ? (
            <span className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-xs font-medium text-ink-secondary">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-bright" />
              {t.common.grid.loadingMore}
            </span>
          ) : (
            <button
              type="button"
              onClick={onLoadMore}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface px-5 text-xs font-semibold leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:text-accent-bright"
            >
              {t.common.grid.loadMore}
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
