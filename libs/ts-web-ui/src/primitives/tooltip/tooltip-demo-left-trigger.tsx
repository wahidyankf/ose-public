import type { JSX } from "react";
import { TooltipTrigger } from "./tooltip";
import { Button } from "#ui/primitives/button";

const LEFT_LABEL = "Left";

export function TooltipDemoLeftTrigger(): JSX.Element {
  return (
    <TooltipTrigger asChild>
      <Button variant="outline" size="sm">
        {LEFT_LABEL}
      </Button>
    </TooltipTrigger>
  );
}
