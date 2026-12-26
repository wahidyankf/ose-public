import type { JSX } from "react";
import { DialogDescription, DialogHeader, DialogTitle } from "./dialog";

const TERMS_OF_SERVICE_LABEL = "Terms of service";
const TERMS_DESCRIPTION = "Please read the terms carefully before proceeding.";

export function DialogStoryHeader5(): JSX.Element {
  return (
    <DialogHeader>
      <DialogTitle>{TERMS_OF_SERVICE_LABEL}</DialogTitle>
      <DialogDescription>{TERMS_DESCRIPTION}</DialogDescription>
    </DialogHeader>
  );
}
