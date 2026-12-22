import type { JSX } from "react";
import { DialogDescription, DialogHeader, DialogTitle } from "./dialog";

const NO_CLOSE_BUTTON_LABEL = "No close button";
const HIDDEN_CLOSE_DESCRIPTION = "This dialog hides the default close button in the top-right corner.";

export function DialogStoryHeader3(): JSX.Element {
  return (
    <DialogHeader>
      <DialogTitle>{NO_CLOSE_BUTTON_LABEL}</DialogTitle>
      <DialogDescription>{HIDDEN_CLOSE_DESCRIPTION}</DialogDescription>
    </DialogHeader>
  );
}
