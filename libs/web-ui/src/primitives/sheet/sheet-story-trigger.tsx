import type { JSX } from "react";
import { SheetTrigger } from "./sheet";
import { Button } from "#ui/primitives/button";

const OPEN_SHEET_LABEL = "Open Sheet";

export function SheetStoryTrigger(): JSX.Element {
  return (
    <SheetTrigger asChild>
      <Button variant="outline">{OPEN_SHEET_LABEL}</Button>
    </SheetTrigger>
  );
}
