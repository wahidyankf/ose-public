import type { JSX } from "react";
import { SheetFooter } from "./sheet";
import { Button } from "#ui/primitives/button";

const SAVE_CHANGES_LABEL = "Save changes";

export function SheetStoryFooter(): JSX.Element {
  return (
    <SheetFooter>
      <Button>{SAVE_CHANGES_LABEL}</Button>
    </SheetFooter>
  );
}
