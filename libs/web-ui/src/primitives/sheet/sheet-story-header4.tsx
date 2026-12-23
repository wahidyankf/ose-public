import type { JSX } from "react";
import { SheetDescription, SheetHeader, SheetTitle } from "./sheet";

const BOTTOM_SHEET_LABEL = "Bottom Sheet";
const BOTTOM_SHEET_DESCRIPTION = "This sheet slides in from the bottom.";

export function SheetStoryHeader4(): JSX.Element {
  return (
    <SheetHeader>
      <SheetTitle>{BOTTOM_SHEET_LABEL}</SheetTitle>
      <SheetDescription>{BOTTOM_SHEET_DESCRIPTION}</SheetDescription>
    </SheetHeader>
  );
}
