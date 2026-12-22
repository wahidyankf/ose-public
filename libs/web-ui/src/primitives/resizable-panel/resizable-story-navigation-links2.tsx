import type { JSX } from "react";

const FIRST_OVERFLOWING_LABEL = "A very long label that overflows the narrow panel width";
const SECOND_OVERFLOWING_LABEL = "Another overflowing label to demonstrate horizontal scroll";

export function ResizableStoryNavigationLinks2(): JSX.Element {
  return (
    <ul className="min-w-max space-y-1 text-sm text-muted-foreground">
      <li>{FIRST_OVERFLOWING_LABEL}</li>
      <li>{SECOND_OVERFLOWING_LABEL}</li>
    </ul>
  );
}
