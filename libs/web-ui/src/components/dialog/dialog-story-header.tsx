import type { JSX } from "react";
import { DialogDescription, DialogHeader, DialogTitle } from "./dialog";

const DIALOG_TITLE_LABEL = "Dialog title";
const DIALOG_DESCRIPTION = "This is a dialog description providing more context.";

export function DialogStoryHeader(): JSX.Element {
  return (
    <DialogHeader>
      <DialogTitle>{DIALOG_TITLE_LABEL}</DialogTitle>
      <DialogDescription>{DIALOG_DESCRIPTION}</DialogDescription>
    </DialogHeader>
  );
}
