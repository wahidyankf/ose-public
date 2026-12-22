import type { JSX } from "react";

const LEFT_SHEET_CONTENT = "Left-side sheet content.";

export function SheetStoryBodyText2(): JSX.Element {
  return (
    <div className="flex-1 p-4">
      <p className="text-sm text-muted-foreground">{LEFT_SHEET_CONTENT}</p>
    </div>
  );
}
