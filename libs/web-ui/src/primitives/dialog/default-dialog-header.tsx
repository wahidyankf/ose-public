import type { JSX } from "react";
import { DialogDescription, DialogHeader, DialogTitle } from "./dialog";

const DIALOG_TITLE_LABEL = "Dialog Title";
const DIALOG_DESCRIPTION = "This is a dialog description providing additional context.";

export function DefaultDialogHeader(): JSX.Element {
  return (
    <DialogHeader>
      <DialogTitle>{DIALOG_TITLE_LABEL}</DialogTitle>
      <DialogDescription>{DIALOG_DESCRIPTION}</DialogDescription>
    </DialogHeader>
  );
}
