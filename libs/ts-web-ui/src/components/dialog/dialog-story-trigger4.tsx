import type { JSX } from "react";
import { Button } from "#ui/components/button";
import { DialogTrigger } from "./dialog";

const EDIT_PROFILE_LABEL = "Edit profile";

export function DialogStoryTrigger4(): JSX.Element {
  return (
    <DialogTrigger asChild>
      <Button>{EDIT_PROFILE_LABEL}</Button>
    </DialogTrigger>
  );
}
