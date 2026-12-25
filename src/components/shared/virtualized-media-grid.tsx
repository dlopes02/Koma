'use client';

import { useWindowVirtualizer } from '@tanstack/react-virtual';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

interface VirtualizedMediaGridProps<T> {
  items: readonly T[];
  getItemKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  estimateRowHeight?: number;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  onLoadMore?: () => void;
}

function resolveColumnsForWidth(width: number): number {
  if (width >= 1024) {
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
  estimateRowHeight = 204,
  hasNextPage = false,
  isFetchingNextPage = false,
  onLoadMore,
}: VirtualizedMediaGridProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [columns, setColumns] = useState<number>(3);
  const [scrollMargin, setScrollMargin] = useState<number>(0);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    const measure = () => {
      const rect = element.getBoundingClientRect();
      const nextColumns = resolveColumnsForWidth(rect.width || window.innerWidth);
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
  }, []);

  const rows = useMemo(() => {
    const grouped: T[][] = [];
    const safeCols = Math.max(1, columns);
    for (let index = 0; index < items.length; index += safeCols) {
      grouped.push(items.slice(index, index + safeCols));
    }
    return grouped;
  }, [items, columns]);

  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => estimateRowHeight,
    overscan: 4,
    scrollMargin,
  });

  const virtualRows = virtualizer.getVirtualItems();
  const lastVirtualRowIndex =
    virtualRows.length > 0 ? virtualRows[virtualRows.length - 1]?.index : undefined;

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

  const gridColsClass =
    columns === 3
      ? 'grid-cols-3'
      : columns === 2
        ? 'grid-cols-2'
        : 'grid-cols-1';

  return (
    <div ref={containerRef} className="w-full">
      <div
        className="relative w-full"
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
              key={virtualRow.key}
              data-index={virtualRow.index}
              ref={virtualizer.measureElement}
              className="absolute left-0 top-0 w-full pb-4"
              style={{
                transform: `translateY(${virtualRow.start - virtualizer.options.scrollMargin}px)`,
              }}
            >
              <div className={`grid gap-4 ${gridColsClass}`}>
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
            <span className="inline-flex items-center gap-2 rounded-full border border-zinc-800/80 bg-zinc-900/60 px-4 py-1.5 text-xs text-zinc-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
              A carregar mais…
            </span>
          ) : (
            <button
              type="button"
              onClick={onLoadMore}
              className="rounded-full border border-zinc-800 bg-zinc-900/70 px-4 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100"
            >
              Carregar mais obras
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
