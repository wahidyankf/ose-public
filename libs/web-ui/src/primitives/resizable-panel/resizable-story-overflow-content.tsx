import type { JSX } from "react";
import { ResizableStoryNavigationLinks2 } from "./resizable-story-navigation-links2";

const NAVIGATION_LABEL = "Navigation";

export function ResizableStoryOverflowContent(): JSX.Element {
  return (
    <div className="h-full overflow-x-auto p-4">
      <h4 className="mb-2 min-w-max text-sm font-medium">{NAVIGATION_LABEL}</h4>
      <ResizableStoryNavigationLinks2 />
    </div>
  );
}
