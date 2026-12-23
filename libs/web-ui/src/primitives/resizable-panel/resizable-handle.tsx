"use client";
import type { JSX, KeyboardEvent, PointerEvent } from "react";
import { cn } from "#ui/utils/cn";
import { KEY_DELTA_SIGN } from "./key-delta-sign";
import type { ResizableHandleProps } from "./resizable-handle-props";

export function ResizableHandle({
  width,
  minPx,
  maxPx,
  keyboardStep,
  onDragDelta,
  onDragEnd,
  onKeyDelta,
  onAbsolute,
  onReset,
  className,
  "aria-label": ariaLabel = "Resize panel",
  ...props
}: ResizableHandleProps): JSX.Element {
  const handlePointerDown = (event: Readonly<Pick<PointerEvent<HTMLDivElement>, "clientX">>): void => {
    const startX = event.clientX;

    const handlePointerMove = (moveEvent: Readonly<Pick<PointerEvent, "clientX">>): void => {
      onDragDelta(moveEvent.clientX - startX);
    };

    const handlePointerUp = (): void => {
      onDragEnd();
      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerup", handlePointerUp);
    };

    document.addEventListener("pointermove", handlePointerMove);
    document.addEventListener("pointerup", handlePointerUp);
  };

  const handleKeyDown = (event: Readonly<Pick<KeyboardEvent<HTMLDivElement>, "key">>): void => {
    const sign = KEY_DELTA_SIGN[event.key];
    if (sign !== undefined) {
      onKeyDelta(sign * keyboardStep);
      return;
    }
    // WAI-ARIA APG separator convention: Home/End jump to the band's bounds.
    if (event.key === "Home") {
      onAbsolute(minPx);
    } else if (event.key === "End") {
      onAbsolute(maxPx);
    }
  };

  return (
    // The outer element reserves the same `w-1` of flex layout space the handle always has;
    // the actual interactive hit target is the absolutely-positioned inner element below,
    // widened well past the visible line so it meets WCAG 2.5.8's 24x24 CSS px minimum
    // without shifting layout (see EWT-002 in this plan's rule-15 retest).
    <div className="group relative w-1 shrink-0">
      <div
        data-slot="resizable-panel-handle"
        role="separator"
        aria-orientation="vertical"
        aria-label={ariaLabel}
        title={ariaLabel}
        aria-valuemin={minPx}
        aria-valuemax={maxPx}
        aria-valuenow={width}
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onKeyDown={handleKeyDown}
        onDoubleClick={onReset}
        className={cn(
          "absolute inset-y-0 -right-2.5 -left-2.5 flex cursor-col-resize touch-none items-stretch justify-center select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          className,
        )}
        {...props}
      >
        <span
          aria-hidden="true"
          className="w-1 bg-muted-foreground transition-colors group-hover:bg-accent-foreground group-focus-visible:bg-accent-foreground"
        />
      </div>
    </div>
  );
}
