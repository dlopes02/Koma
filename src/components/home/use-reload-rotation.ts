'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Index in `[0, total)` that advances once per page load and wraps around.
 * Renders 0 on the server and on hydration, then moves to the stored index.
 */
export function useReloadRotation(storageKey: string, total: number): number {
  const [index, setIndex] = useState(0);
  const resolvedRef = useRef<number | null>(null);

  useEffect(() => {
    if (total <= 1) {
      return;
    }

    if (resolvedRef.current === null) {
      let next = 0;
      try {
        const stored = Number.parseInt(
          window.sessionStorage.getItem(storageKey) ?? '',
          10,
        );
        next =
          Number.isFinite(stored) && stored >= 0 ? (stored + 1) % total : 0;
        window.sessionStorage.setItem(storageKey, String(next));
      } catch {
        // Ignore storage errors in restricted browsing contexts.
      }
      resolvedRef.current = next;
    }

    const target = resolvedRef.current;
    const frameId = window.requestAnimationFrame(() => setIndex(target));
    return () => window.cancelAnimationFrame(frameId);
  }, [storageKey, total]);

  return index;
}
