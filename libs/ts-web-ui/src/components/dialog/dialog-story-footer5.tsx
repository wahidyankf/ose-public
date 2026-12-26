import type { JSX } from "react";
import { Button } from "#ui/components/button";
import { DialogFooter } from "./dialog";

const DECLINE_LABEL = "Decline";
const ACCEPT_LABEL = "Accept";

export function DialogStoryFooter5(): JSX.Element {
  return (
    <DialogFooter>
      <Button variant="outline">{DECLINE_LABEL}</Button>
      <Button>{ACCEPT_LABEL}</Button>
    </DialogFooter>
  );
}
