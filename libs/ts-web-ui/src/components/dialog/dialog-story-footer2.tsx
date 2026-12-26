import type { JSX } from "react";
import { Button } from "#ui/components/button";
import { DialogFooter } from "./dialog";

const DELETE_LABEL = "Delete";
const CANCEL_LABEL = "Cancel";

export function DialogStoryFooter2(): JSX.Element {
  return (
    <DialogFooter>
      <Button variant="outline">{CANCEL_LABEL}</Button>
      <Button variant="destructive">{DELETE_LABEL}</Button>
    </DialogFooter>
  );
}
