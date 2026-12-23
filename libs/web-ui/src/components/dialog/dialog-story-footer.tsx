import type { JSX } from "react";
import { Button } from "#ui/components/button";
import { DialogFooter } from "./dialog";

const CONFIRM_LABEL = "Confirm";
const CANCEL_LABEL = "Cancel";

export function DialogStoryFooter(): JSX.Element {
  return (
    <DialogFooter>
      <Button variant="outline">{CANCEL_LABEL}</Button>
      <Button>{CONFIRM_LABEL}</Button>
    </DialogFooter>
  );
}
