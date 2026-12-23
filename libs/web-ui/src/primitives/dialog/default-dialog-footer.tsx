import type { JSX } from "react";
import { DialogFooter } from "./dialog";
import { Button } from "#ui/primitives/button";

const CANCEL_LABEL = "Cancel";
const CONFIRM_LABEL = "Confirm";

export function DefaultDialogFooter(): JSX.Element {
  return (
    <DialogFooter>
      <Button variant="outline">{CANCEL_LABEL}</Button>
      <Button>{CONFIRM_LABEL}</Button>
    </DialogFooter>
  );
}
