import type { JSX } from "react";
import { SheetDescription, SheetHeader, SheetTitle } from "./sheet";

const TOP_SHEET_LABEL = "Top Sheet";
const TOP_SHEET_DESCRIPTION = "This sheet slides in from the top.";

export function SheetStoryHeader3(): JSX.Element {
  return (
    <SheetHeader>
      <SheetTitle>{TOP_SHEET_LABEL}</SheetTitle>
      <SheetDescription>{TOP_SHEET_DESCRIPTION}</SheetDescription>
    </SheetHeader>
  );
}
