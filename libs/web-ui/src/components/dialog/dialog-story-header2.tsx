import type { JSX } from "react";
import { DialogDescription, DialogHeader, DialogTitle } from "./dialog";

const CONFIRM_ACTION_LABEL = "Confirm action";
const CONFIRMATION_DESCRIPTION = "Are you sure you want to proceed? This action cannot be undone.";

export function DialogStoryHeader2(): JSX.Element {
  return (
    <DialogHeader>
      <DialogTitle>{CONFIRM_ACTION_LABEL}</DialogTitle>
      <DialogDescription>{CONFIRMATION_DESCRIPTION}</DialogDescription>
    </DialogHeader>
  );
}
