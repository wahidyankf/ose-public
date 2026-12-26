"use client";

import { useRef, useSyncExternalStore } from "react";

// Nothing outside React changes the viewport this hook reads, so there is nothing to subscribe to.
function subscribeNothing(): () => void {
  return (): void => {
    // Nothing to unsubscribe from.
  };
}

/**
 * Resolves the viewport width the panel's bounds are computed from. The server and the first client render both use
 * `viewportPx ?? 0`, which never reads `window`, so the hydrated HTML matches. After hydration the real viewport width
 * takes over, without an effect.
 * @param {number | undefined} viewportPx - Viewport width supplied by the consumer, if any.
 * @returns {number} The viewport width in pixels.
 */
export function useResolvedViewportPx(viewportPx: number | undefined): number {
  return useSyncExternalStore(
    subscribeNothing,
    () => viewportPx ?? globalThis.window.innerWidth,
    () => viewportPx ?? 0,
  );
}

/**
 * Holds the width reached mid-drag, so the drag-end handler can commit exactly that value once.
 * A ref is a stable, mutable identity across renders, so the drag-delta and drag-end closures see
 * the same value.
 * @returns {{ current: number | null }} The mutable drag-width ref.
 */
export function useDragWidthRef(): { current: number | null } {
  return useRef<number | null>(null);
}
