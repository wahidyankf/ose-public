import type { JSX } from "react";
import { Button } from "#ui/components/button";
import { DialogTrigger } from "./dialog";

const OPEN_DIALOG_LABEL = "Open dialog";

export function DialogStoryTrigger(): JSX.Element {
  return (
    <DialogTrigger asChild>
      <Button variant="outline">{OPEN_DIALOG_LABEL}</Button>
    </DialogTrigger>
  );
}
