"use client";
import { useDragWidthRef, useResolvedViewportPx } from "./use-panel-state";
import type { ComponentProps, JSX, ReactNode } from "react";
import { cn } from "#ui/utils/cn";
import { clampWidth, DEFAULT_WIDTH, MIN_PCT, MAX_PCT } from "./width-model";
import { useResizableWidth } from "./use-resizable-width";
import { ResizableHandle } from "./resizable-handle";

const PERCENT_SCALE = 100;

/**
 * Applies a pixel delta (from a pointer drag or a keyboard step) to a base width, clamping the
 * result into the `[minPct, maxPct]` band of the viewport. Shared by both the drag and keyboard
 * width-update paths so clamping logic never lives in more than one place.
 * @param {number} baseWidth - The panel's width in pixels before the change.
 * @param {number} deltaPx - Signed width change in pixels.
 * @param {number} viewportPx - The viewport width used to compute the allowed limits.
 * @param {number} minPct - Minimum panel width as a percentage of the viewport.
 * @param {number} maxPct - Maximum panel width as a percentage of the viewport.
 * @returns {number} The adjusted width in pixels, clamped to the permitted range.
 */
function applyWidth(baseWidth: number, deltaPx: number, viewportPx: number, minPct: number, maxPct: number): number {
  return clampWidth(baseWidth + deltaPx, viewportPx, minPct, maxPct);
}

/** Default pixel step applied per ArrowLeft/ArrowRight keypress on the handle. */
const KEYBOARD_STEP = 10;

type ResizablePanelProps = ComponentProps<"div"> & {
  /** `localStorage` key under which the width is persisted (see `useResizableWidth`). */
  readonly storageKey: string;
  /** Width to use when no persisted value exists. Defaults to `DEFAULT_WIDTH`. */
  readonly defaultWidth?: number;
  /** Lower band bound, as a percentage of the viewport. Defaults to `MIN_PCT`. */
  readonly minPct?: number;
  /** Upper band bound, as a percentage of the viewport. Defaults to `MAX_PCT`. */
  readonly maxPct?: number;
  /** Viewport width in pixels, used to compute the min/max band. Defaults to `window.innerWidth`. */
  readonly viewportPx?: number;
  /** Pixel step applied per ArrowLeft/ArrowRight keypress on the handle. Defaults to `KEYBOARD_STEP`. */
  readonly keyboardStep?: number;
  /**
   * Accessible name for the handle (`aria-label`). Web-ui primitives are locale-agnostic, so
   * consuming apps must supply a localized string; defaults to the English "Resize panel".
   */
  readonly handleAriaLabel?: string;
  readonly children: ReactNode;
};

function ResizablePanel({
  storageKey,
  defaultWidth = DEFAULT_WIDTH,
  minPct = MIN_PCT,
  maxPct = MAX_PCT,
  viewportPx,
  keyboardStep = KEYBOARD_STEP,
  handleAriaLabel,
  className,
  children,
  ...props
}: ResizablePanelProps): JSX.Element {
  const { width, updateWidth, commitWidth } = useResizableWidth({
    storageKey,
    defaultWidth,
    minPct,
    maxPct,
    viewportPx,
  });
  // Starts at `viewportPx ?? 0` (never reads `window` during render) so the initial client
  // render matches the server-rendered HTML exactly. The real viewport width is read from an external
  // store with `useSyncExternalStore` after hydration, so no effect corrects it.
  const resolvedViewportPx = useResolvedViewportPx(viewportPx);

  const minPx = (minPct / PERCENT_SCALE) * resolvedViewportPx;
  const maxPx = (maxPct / PERCENT_SCALE) * resolvedViewportPx;

  // Tracks the width reached mid-drag so `handleDragEnd` can commit exactly that value once, at
  // `pointerup`. `handleDragDelta` is bound once at `pointerdown` time (see `ResizableHandle`'s
  // `handlePointerDown`) and keeps closing over the pre-drag `width`/`resolvedViewportPx` for the
  // whole drag -- that's fine for the delta math itself (`deltaPx` is the *cumulative* offset
  // from drag start, so `applyWidth(preDragWidth, cumulativeDelta, ...)` stays correct throughout),
  // but it means `handleDragEnd` cannot read the final width off a `width` closure without going
  // stale. A `ref` is a stable, mutable identity across renders, so writes from the (also stale,
  // but referencing the same ref object) `handleDragDelta` closure are visible to `handleDragEnd`.
  const dragWidthRef = useDragWidthRef();

  // Called on every pointermove of an in-progress drag: updates the live/visual width only. Does
  // NOT persist to localStorage -- see tech-docs.md's "Resize sequence (drag)" sequence diagram,
  // which gates the `localStorage.setItem` write to the separate, once-per-drag `onResizeEnd`.
  const handleDragDelta = (deltaPx: number): void => {
    const nextWidth = applyWidth(width, deltaPx, resolvedViewportPx, minPct, maxPct);
    dragWidthRef.current = nextWidth;
    updateWidth(nextWidth);
  };

  // Called once, on pointerup: persists the width the drag settled on. The single commit point
  // for a drag, matching the plan's documented onResizeEnd.
  const handleDragEnd = (): void => {
    if (dragWidthRef.current !== null) {
      commitWidth(dragWidthRef.current);
      dragWidthRef.current = null;
    }
  };

  // Keyboard Arrow-key steps are discrete, single-commit interactions (one keypress = one step),
  // unlike a drag's continuous pointermove stream -- committing (and persisting) immediately here
  // is correct and unaffected by the drag-persist-throttling concern above.
  const handleKeyDelta = (deltaPx: number): void => {
    commitWidth(applyWidth(width, deltaPx, resolvedViewportPx, minPct, maxPct));
  };

  const handleAbsolute = (px: number): void => {
    commitWidth(clampWidth(px, resolvedViewportPx, minPct, maxPct));
  };

  const handleReset = (): void => {
    commitWidth(clampWidth(defaultWidth, resolvedViewportPx, minPct, maxPct));
  };

  return (
    <div
      data-slot="resizable-panel"
      className={cn("relative flex", className)}
      style={{ width: `${width}px` }}
      {...props}
    >
      <div data-slot="resizable-panel-content" className="min-w-0 flex-1 overflow-hidden">
        {children}
      </div>
      <ResizableHandle
        width={width}
        minPx={minPx}
        maxPx={maxPx}
        keyboardStep={keyboardStep}
        onDragDelta={handleDragDelta}
        onDragEnd={handleDragEnd}
        onKeyDelta={handleKeyDelta}
        onAbsolute={handleAbsolute}
        onReset={handleReset}
        aria-label={handleAriaLabel}
      />
    </div>
  );
}

export { ResizablePanel };

export { ResizableHandle } from "./resizable-handle";
