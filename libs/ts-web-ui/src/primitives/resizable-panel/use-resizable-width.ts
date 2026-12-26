"use client";

import { useState, useSyncExternalStore } from "react";

import { useResolvedViewportPx } from "./use-panel-state";
import { clampWidth, DEFAULT_WIDTH, MAX_PCT, MIN_PCT, parsePersistedWidth } from "./width-model";

export interface UseResizableWidthOptions {
  /** `localStorage` key under which the width is persisted. */
  storageKey: string;
  /** Width to use when no persisted value exists. Defaults to `DEFAULT_WIDTH`. */
  defaultWidth?: number;
  /** Lower band bound, as a percentage of the viewport, used to re-clamp a persisted value on mount. Defaults to `MIN_PCT`. */
  minPct?: number;
  /** Upper band bound, as a percentage of the viewport, used to re-clamp a persisted value on mount. Defaults to `MAX_PCT`. */
  maxPct?: number;
  /**
   * Viewport width in pixels, used to re-clamp a persisted value on mount. Defaults to
   * `window.innerWidth`, read after hydration (never during render on the server).
   */
  viewportPx?: number;
}

export interface UseResizableWidthResult {
  /** The current panel width, in pixels. */
  width: number;
  /**
   * Updates the width for live visual feedback only — it does NOT persist to `localStorage`. Intended for every
   * intermediate `pointermove` of an in-progress drag, so a fast drag doesn't fire the synchronous,
   * main-thread-blocking `localStorage.setItem` dozens of times per second. Callers are responsible for clamping the value
   * first, same as `commitWidth`.
   */
  updateWidth: (nextWidth: number) => void;
  /**
   * Commits a new width: updates state and persists it to `localStorage`.
   *
   * Callers are responsible for clamping the value (via `width-model.ts`'s `clampWidth`) before calling this — the hook
   * itself performs no clamping on this path. The stored value is clamped when it is read back, since it may be stale,
   * corrupted, or tampered with.
   *
   * Intended for discrete, single-shot interactions — drag end (`pointerup`), a keyboard Arrow-key step, Home/End, or the
   * double-click reset. NOT for every intermediate `pointermove` of a drag; use `updateWidth` for that.
   */
  commitWidth: (nextWidth: number) => void;
}

// Nothing outside React changes the stored width while the page is open, so there is nothing to subscribe to.
function subscribeNothing(): () => void {
  return (): void => {
    // Nothing to unsubscribe from.
  };
}

// The `readStoredWidth` helper returns the raw stored width, or null when storage is missing or blocked.
function readStoredWidth(storageKey: string): string | null {
  try {
    return globalThis.localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

/**
 * Manages a resizable panel's width, mirroring `theme-toggle.tsx`: the persisted value is read after hydration, so the
 * server and the first client render both start from the default width, and every commit is persisted.
 * @param {UseResizableWidthOptions} options - Width and persistence options.
 * @returns {UseResizableWidthResult} Current width and update functions.
 */
export function useResizableWidth({
  storageKey,
  defaultWidth = DEFAULT_WIDTH,
  minPct = MIN_PCT,
  maxPct = MAX_PCT,
  viewportPx,
}: Readonly<UseResizableWidthOptions>): UseResizableWidthResult {
  const storedRaw = useSyncExternalStore(
    subscribeNothing,
    () => readStoredWidth(storageKey),
    () => null,
  );
  const resolvedViewportPx = useResolvedViewportPx(viewportPx);
  const persisted = parsePersistedWidth(storedRaw);
  const persistedWidth =
    persisted === undefined ? defaultWidth : clampWidth(persisted, resolvedViewportPx, minPct, maxPct);

  // A width set in this session wins over the stored one, so the panel still resizes when storage is blocked.
  const [sessionWidth, setSessionWidth] = useState<number | undefined>();
  const width = sessionWidth ?? persistedWidth;

  const updateWidth = (nextWidth: number): void => {
    setSessionWidth(nextWidth);
  };

  const commitWidth = (nextWidth: number): void => {
    setSessionWidth(nextWidth);
    try {
      globalThis.localStorage.setItem(storageKey, String(nextWidth));
    } catch {
      // Storage can be blocked; the width still applies for this session.
    }
  };

  return { width, updateWidth, commitWidth };
}
