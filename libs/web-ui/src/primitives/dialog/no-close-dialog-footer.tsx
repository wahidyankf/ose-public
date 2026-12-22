import type { JSX } from "react";
import { DialogFooter } from "./dialog";
import { Button } from "#ui/primitives/button";

const DISMISS_LABEL = "Dismiss";

export function NoCloseDialogFooter(): JSX.Element {
  return (
    <DialogFooter>
      <Button>{DISMISS_LABEL}</Button>
    </DialogFooter>
  );
}
