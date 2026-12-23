import type { JSX } from "react";

const SHEET_CONTENT = "Sheet content goes here.";

export function SheetStoryBodyText(): JSX.Element {
  return (
    <div className="flex-1 p-4">
      <p className="text-sm text-muted-foreground">{SHEET_CONTENT}</p>
    </div>
  );
}
