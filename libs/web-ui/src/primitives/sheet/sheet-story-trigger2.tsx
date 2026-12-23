import type { JSX } from "react";
import { SheetTrigger } from "./sheet";
import { Button } from "#ui/primitives/button";

const OPEN_LEFT_SHEET_LABEL = "Open Left Sheet";

export function SheetStoryTrigger2(): JSX.Element {
  return (
    <SheetTrigger asChild>
      <Button variant="outline">{OPEN_LEFT_SHEET_LABEL}</Button>
    </SheetTrigger>
  );
}
