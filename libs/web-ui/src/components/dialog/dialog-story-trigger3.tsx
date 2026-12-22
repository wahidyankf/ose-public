import type { JSX } from "react";
import { Button } from "#ui/components/button";
import { DialogTrigger } from "./dialog";

const OPEN_WITHOUT_CLOSE_LABEL = "Open (no close button)";

export function DialogStoryTrigger3(): JSX.Element {
  return (
    <DialogTrigger asChild>
      <Button variant="outline">{OPEN_WITHOUT_CLOSE_LABEL}</Button>
    </DialogTrigger>
  );
}
