import type { JSX } from "react";
import { TooltipTrigger } from "#ui/primitives/tooltip";

const SAVE_TRIGGER_LABEL = "Save";

export function TooltipTestTrigger(): JSX.Element {
  return (
    <TooltipTrigger asChild>
      <button type="button">{SAVE_TRIGGER_LABEL}</button>
    </TooltipTrigger>
  );
}
