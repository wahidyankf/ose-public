import type { JSX } from "react";
import { TooltipTrigger } from "./tooltip";
import { Button } from "#ui/primitives/button";

const BOTTOM_LABEL = "Bottom";

export function TooltipDemoBottomTrigger(): JSX.Element {
  return (
    <TooltipTrigger asChild>
      <Button variant="outline" size="sm">
        {BOTTOM_LABEL}
      </Button>
    </TooltipTrigger>
  );
}
