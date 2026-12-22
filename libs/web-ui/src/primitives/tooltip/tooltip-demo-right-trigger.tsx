import type { JSX } from "react";
import { TooltipTrigger } from "./tooltip";
import { Button } from "#ui/primitives/button";

const RIGHT_LABEL = "Right";

export function TooltipDemoRightTrigger(): JSX.Element {
  return (
    <TooltipTrigger asChild>
      <Button variant="outline" size="sm">
        {RIGHT_LABEL}
      </Button>
    </TooltipTrigger>
  );
}
