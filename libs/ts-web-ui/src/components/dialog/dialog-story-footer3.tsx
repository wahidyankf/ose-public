import type { JSX } from "react";
import { Button } from "#ui/components/button";
import { DialogFooter } from "./dialog";

const DONE_LABEL = "Done";
const CANCEL_LABEL = "Cancel";

export function DialogStoryFooter3(): JSX.Element {
  return (
    <DialogFooter>
      <Button variant="outline">{CANCEL_LABEL}</Button>
      <Button>{DONE_LABEL}</Button>
    </DialogFooter>
  );
}
