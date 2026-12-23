import type { JSX } from "react";

const RESIZE_INSTRUCTION =
  "Drag the handle on the right edge of the panel, or focus it and press ArrowLeft / ArrowRight.";

export function ResizableStoryResizeInstructions(): JSX.Element {
  return (
    <div className="flex-1 p-4">
      <p className="text-sm text-muted-foreground">{RESIZE_INSTRUCTION}</p>
    </div>
  );
}
