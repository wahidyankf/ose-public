import type { JSX } from "react";
import { Button } from "#ui/components/button";
import { DialogTrigger } from "./dialog";

const OPEN_LABEL = "Open";

export function DialogStoryTrigger2(): JSX.Element {
  return (
    <DialogTrigger asChild>
      <Button>{OPEN_LABEL}</Button>
    </DialogTrigger>
  );
}
