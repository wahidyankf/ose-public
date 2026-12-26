import type { JSX } from "react";
import { DialogHeader, DialogTitle, DialogDescription } from "#ui/primitives/dialog";

const DIALOG_DESCRIPTION = "Description";
const FIXTURE_TITLE_TEXT = "Title";

export function DialogTestHeader(): JSX.Element {
  return (
    <DialogHeader>
      <DialogTitle>{FIXTURE_TITLE_TEXT}</DialogTitle>
      <DialogDescription>{DIALOG_DESCRIPTION}</DialogDescription>
    </DialogHeader>
  );
}
