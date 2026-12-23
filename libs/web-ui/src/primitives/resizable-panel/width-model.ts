/**
 * Pure width-calculation core for the resizable-panel primitive.
 *
 * No React dependency, no DOM dependency — consumed later by a React hook
 * (`useResizableWidth`) that owns the stateful/side-effecting concerns
 * (localStorage, pointer events, keyboard events).
 */

/** Minimum panel width as a percentage of the viewport width. */
export const MIN_PCT = 15;

/** Maximum panel width as a percentage of the viewport width. */
export const MAX_PCT = 35;

/** Default panel width in pixels, used when no persisted value exists. */
export const DEFAULT_WIDTH = 250;

const PERCENT = 100;

/**
 * Clamps a requested pixel width into a min/max percentage-of-viewport band.
 *
 * The requested and viewport widths are in pixels; the bounds are percentages
 * of the viewport. The result is a pixel width within those bounds.
 * @param {number} requestedPx - Requested width in pixels.
 * @param {number} viewportPx - Viewport width in pixels.
 * @param {number} minPct - Minimum percentage of viewport width.
 * @param {number} maxPct - Maximum percentage of viewport width.
 * @returns {number} The clamped width in pixels.
 */
export function clampWidth(requestedPx: number, viewportPx: number, minPct: number, maxPct: number): number {
  const minPx = (minPct / PERCENT) * viewportPx;
  const maxPx = (maxPct / PERCENT) * viewportPx;

  return Math.min(Math.max(requestedPx, minPx), maxPx);
}

/**
 * Parses a raw string (e.g. read from `localStorage`) into a persisted width.
 *
 * Returns the parsed pixel width, or `undefined` if the value is missing or
 * cannot be parsed.
 * @param {string | null} raw - Persisted value, if present.
 * @returns {number | undefined} Parsed width in pixels, if valid.
 */
export function parsePersistedWidth(raw: string | null): number | undefined {
  if (raw === null) {
    return undefined;
  }

  const parsed = Number(raw);

  return Number.isFinite(parsed) ? parsed : undefined;
}
