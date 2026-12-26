import type { JSX } from "react";
import { DialogDescription, DialogHeader, DialogTitle } from "./dialog";

const NO_CLOSE_BUTTON_LABEL = "No Close Button";
const HIDDEN_CLOSE_DESCRIPTION = "This dialog hides the default close button.";

export function NoCloseDialogHeader(): JSX.Element {
  return (
    <DialogHeader>
      <DialogTitle>{NO_CLOSE_BUTTON_LABEL}</DialogTitle>
      <DialogDescription>{HIDDEN_CLOSE_DESCRIPTION}</DialogDescription>
    </DialogHeader>
  );
}
