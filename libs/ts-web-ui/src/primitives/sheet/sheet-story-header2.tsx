import type { JSX } from "react";
import { SheetDescription, SheetHeader, SheetTitle } from "./sheet";

const LEFT_SHEET_LABEL = "Left Sheet";
const LEFT_SHEET_DESCRIPTION = "This sheet slides in from the left.";

export function SheetStoryHeader2(): JSX.Element {
  return (
    <SheetHeader>
      <SheetTitle>{LEFT_SHEET_LABEL}</SheetTitle>
      <SheetDescription>{LEFT_SHEET_DESCRIPTION}</SheetDescription>
    </SheetHeader>
  );
}
