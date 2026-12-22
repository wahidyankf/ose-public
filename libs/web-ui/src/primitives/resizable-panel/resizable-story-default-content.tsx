import type { JSX } from "react";
import { ResizableStoryNavigationLinks } from "./resizable-story-navigation-links";

const NAVIGATION_LABEL = "Navigation";

export function ResizableStoryDefaultContent(): JSX.Element {
  return (
    <div className="h-full p-4">
      <h4 className="mb-2 text-sm font-medium">{NAVIGATION_LABEL}</h4>
      <ResizableStoryNavigationLinks />
    </div>
  );
}
