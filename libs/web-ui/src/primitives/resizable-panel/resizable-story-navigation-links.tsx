import type { JSX } from "react";

const GETTING_STARTED_LABEL = "Getting started";
const GUIDES_LABEL = "Guides";
const API_REFERENCE_LABEL = "API reference";

export function ResizableStoryNavigationLinks(): JSX.Element {
  return (
    <ul className="space-y-1 text-sm text-muted-foreground">
      <li>{GETTING_STARTED_LABEL}</li>
      <li>{GUIDES_LABEL}</li>
      <li>{API_REFERENCE_LABEL}</li>
    </ul>
  );
}
