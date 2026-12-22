import type { JSX } from "react";
import { DialogDescription, DialogHeader, DialogTitle } from "./dialog";

const EDIT_PROFILE_LABEL = "Edit profile";
const PROFILE_DESCRIPTION = "Make changes to your profile. Click save when you are done.";

export function DialogStoryHeader4(): JSX.Element {
  return (
    <DialogHeader>
      <DialogTitle>{EDIT_PROFILE_LABEL}</DialogTitle>
      <DialogDescription>{PROFILE_DESCRIPTION}</DialogDescription>
    </DialogHeader>
  );
}
