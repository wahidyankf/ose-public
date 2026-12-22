import type { JSX } from "react";

const MINIMUM_WIDTH_EXPLANATION =
  "The panel starts at its minimum width; long labels scroll horizontally instead of clipping.";

export function ResizableStoryWidthInstructions(): JSX.Element {
  return (
    <div className="flex-1 p-4">
      <p className="text-sm text-muted-foreground">{MINIMUM_WIDTH_EXPLANATION}</p>
    </div>
  );
}
