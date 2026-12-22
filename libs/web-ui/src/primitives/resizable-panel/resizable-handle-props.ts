export type ResizableHandleProps = React.ComponentProps<"div"> & {
  /** The handle sets its own pointer handler, so a caller cannot pass one. */
  readonly onPointerDown?: never;
  /** The panel's current width, in pixels — exposed to assistive tech via `aria-valuenow`. */
  width: number;
  /** The band's lower bound in pixels — exposed via `aria-valuemin`. */
  minPx: number;
  /** The band's upper bound in pixels — exposed via `aria-valuemax`. */
  maxPx: number;
  /** Pixel step applied per ArrowLeft/ArrowRight keypress. */
  keyboardStep: number;
  /** Called on every `pointermove` of an in-progress drag — live visual update, no persist. */
  onDragDelta: (deltaPx: number) => void;
  /** Called once, on `pointerup` — the single commit/persist point for a drag. */
  onDragEnd: () => void;
  /** Called on a keyboard Arrow-key step — a discrete, single-shot commit/persist. */
  onKeyDelta: (deltaPx: number) => void;
  /** Jumps directly to an absolute pixel width (clamped), used by the Home/End keys. */
  onAbsolute: (px: number) => void;
  /** Resets the panel back to its default width, used by a double-click on the handle. */
  onReset: () => void;
};
