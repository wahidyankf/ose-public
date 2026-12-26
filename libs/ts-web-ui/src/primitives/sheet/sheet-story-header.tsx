import type { JSX } from "react";
import { SheetDescription, SheetHeader, SheetTitle } from "./sheet";

const SHEET_TITLE_LABEL = "Sheet Title";
const SHEET_DESCRIPTION = "Make changes here. Click save when done.";

export function SheetStoryHeader(): JSX.Element {
  return (
    <SheetHeader>
      <SheetTitle>{SHEET_TITLE_LABEL}</SheetTitle>
      <SheetDescription>{SHEET_DESCRIPTION}</SheetDescription>
    </SheetHeader>
  );
}
