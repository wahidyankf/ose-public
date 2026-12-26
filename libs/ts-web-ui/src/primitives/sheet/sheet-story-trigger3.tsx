import type { JSX } from "react";
import { SheetTrigger } from "./sheet";
import { Button } from "#ui/primitives/button";

const OPEN_TOP_SHEET_LABEL = "Open Top Sheet";

export function SheetStoryTrigger3(): JSX.Element {
  return (
    <SheetTrigger asChild>
      <Button variant="outline">{OPEN_TOP_SHEET_LABEL}</Button>
    </SheetTrigger>
  );
}
