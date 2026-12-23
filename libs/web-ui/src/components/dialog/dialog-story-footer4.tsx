import type { JSX } from "react";
import { Button } from "#ui/components/button";
import { DialogFooter } from "./dialog";

const CANCEL_LABEL = "Cancel";
const SAVE_CHANGES_LABEL = "Save changes";

export function DialogStoryFooter4(): JSX.Element {
  return (
    <DialogFooter>
      <Button variant="outline">{CANCEL_LABEL}</Button>
      <Button>{SAVE_CHANGES_LABEL}</Button>
    </DialogFooter>
  );
}
