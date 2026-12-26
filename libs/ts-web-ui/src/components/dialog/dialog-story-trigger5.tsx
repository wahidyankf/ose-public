import type { JSX } from "react";
import { Button } from "#ui/components/button";
import { DialogTrigger } from "./dialog";

const OPEN_LONG_DIALOG_LABEL = "Open long dialog";

export function DialogStoryTrigger5(): JSX.Element {
  return (
    <DialogTrigger asChild>
      <Button variant="outline">{OPEN_LONG_DIALOG_LABEL}</Button>
    </DialogTrigger>
  );
}
