import type { JSX } from "react";
import { SheetTrigger } from "./sheet";
import { Button } from "#ui/primitives/button";

const OPEN_BOTTOM_SHEET_LABEL = "Open Bottom Sheet";

export function SheetStoryTrigger4(): JSX.Element {
  return (
    <SheetTrigger asChild>
      <Button variant="outline">{OPEN_BOTTOM_SHEET_LABEL}</Button>
    </SheetTrigger>
  );
}
